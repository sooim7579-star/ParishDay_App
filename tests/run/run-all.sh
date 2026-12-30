#!/bin/bash
# 50주년 출석앱 전체 시험을 한 번에(12/30). 실제 서버·실제 명단은 쓰지 않고, 이 기기 안의 Firebase 시험 서버(에뮬레이터)만 써요.
# 쓰는 법: bash tests/run/run-all.sh   (결과: $WORK/summary.txt)
# 포트를 바꿔 다른 시험과 같이 돌리려면: WEBP=8866 FSP=8280 AUTHP=9299 HUBP=4710 LOGP=4810 WSP=9152 bash tests/run/run-all.sh
set -u
{   # 전체를 한 번에 읽어 두고 실행(도는 중에 이 파일을 고쳐도 안전)
REPO=$(cd "$(dirname "$0")/../.." && pwd); WORK=${WORK:-/tmp/pd-runall}
WEBP=${WEBP:-8766}; FSP=${FSP:-8080}; AUTHP=${AUTHP:-9099}; HUBP=${HUBP:-4400}; LOGP=${LOGP:-4500}; WSP=${WSP:-9150}; PROJ=${PROJ:-demo-parish}
rm -rf "$WORK"; mkdir -p "$WORK/web" "$WORK/fb" "$WORK/tests" "$WORK/out"
cp -r "$REPO/web/." "$WORK/web/"
cat > "$WORK/web/config.js" <<CFG
window.PD_CONFIG = {
  firebase: { apiKey: 'demo-key', authDomain: '$PROJ.firebaseapp.com', projectId: '$PROJ', appId: 'demo-app' },
  emulator: { host: 'localhost', firestorePort: $FSP, authPort: $AUTHP }
};
CFG
cp "$REPO/firebase/firestore.rules" "$WORK/fb/"
echo "{\"firestore\":{\"rules\":\"firestore.rules\"},\"emulators\":{\"auth\":{\"port\":$AUTHP},\"firestore\":{\"port\":$FSP,\"websocketPort\":$WSP},\"ui\":{\"enabled\":false},\"hub\":{\"port\":$HUBP},\"logging\":{\"port\":$LOGP},\"singleProjectMode\":true}}" > "$WORK/fb/firebase.json"
# 도구: firebase-tools·exceljs·playwright(이미 있으면 그대로)
FB=${FB:-/tmp/fb/node_modules/.bin/firebase}
[ -x "$FB" ] || { mkdir -p /tmp/fb && (cd /tmp/fb && npm i -s firebase-tools >/dev/null 2>&1); }
(cd "$WORK" && npm i -s exceljs >/dev/null 2>&1)
export NODE_PATH="$WORK/node_modules:$(npm root -g)"
export LANG=C.UTF-8
# 시험 서버 켜기
emu_up(){ (cd "$WORK/fb" && nohup "$FB" emulators:start --only firestore,auth --project $PROJ >> "$WORK/emu.log" 2>&1 &)
  for i in $(seq 1 60); do sleep 3; curl -s --noproxy localhost -o /dev/null http://localhost:$FSP/ && curl -s --noproxy localhost -o /dev/null http://localhost:$AUTHP/ && break; done; }
emu_down(){ pkill -f "project $PROJ\$" 2>/dev/null; pkill -f "websocket_port $WSP" 2>/dev/null; sleep 4; }
emu_up
nohup node "$REPO/tests/run/gz-server.js" "$WORK/web" $WEBP > /dev/null 2>&1 &
WEBPID=$!; sleep 1
reset(){ curl -s --noproxy localhost -X DELETE "http://localhost:$FSP/emulator/v1/projects/$PROJ/databases/(default)/documents" >/dev/null; curl -s --noproxy localhost -X DELETE "http://localhost:$AUTHP/emulator/v1/projects/$PROJ/accounts" >/dev/null; }
# 시험 파일은 한 서버 주소로 바꿔서 씀(8766·8767·8768 → WEBP)
for f in "$REPO"/tests/*-firebase.js; do sed -E "s/localhost:876[678]/localhost:$WEBP/g" "$f" > "$WORK/tests/$(basename "$f")"; done
mkdir -p /tmp/hide; node "$REPO/tests/run/mk-hide-file.js" /tmp/hide/test.xlsx
SUITES=${SUITES:-"simple lock hide-many youth groups multi-staff demo-flow qr-self find-me fix-admin mobile-net shared-phone"}
LOOPN=${LOOPN:-20}   # 시연 순서 반복 횟수(0이면 안 함)
node "$REPO/tests/run/mk-loop-files.js" "$WORK/roster_fake.xlsx" "$WORK/t.xlsx"
: > "$WORK/summary.txt"; tot=0; bad=0
for s in $SUITES; do
  reset; mkdir -p "$WORK/out/$s"; [ -d "$REPO/tests/run/fixtures/$s" ] && cp "$REPO/tests/run/fixtures/$s/"* "$WORK/out/$s/"
  ARG="$WORK/out/$s"; [ "$s" = hide-many ] && ARG=/tmp/hide/test.xlsx
  ( cd "$WORK/tests" && timeout 600 node "$s-firebase.js" "$ARG" > "$WORK/out/$s.log" 2>&1 ); rc=$?
  okn=$(grep -c '^ok' "$WORK/out/$s.log"); fl=$(grep -c 'FAIL' "$WORK/out/$s.log")
  tot=$((tot+1)); if [ $rc -ne 0 ] || [ $fl -gt 0 ]; then bad=$((bad+1)); st=FAIL; else st=OK; fi
  echo "$st $s 통과 $okn 실패 $fl (종료 $rc)" | tee -a "$WORK/summary.txt"
  if [ "$s" = fix-admin ]; then reset; ( cd "$WORK/tests" && PHONE=1 timeout 600 node fix-admin-firebase.js > "$WORK/out/fix-admin-phone.log" 2>&1 ); rc=$?; okn=$(grep -c '^ok' "$WORK/out/fix-admin-phone.log"); fl=$(grep -c FAIL "$WORK/out/fix-admin-phone.log"); tot=$((tot+1)); if [ $rc -ne 0 ] || [ $fl -gt 0 ]; then bad=$((bad+1)); st=FAIL; else st=OK; fi; echo "$st fix-admin(휴대폰) 통과 $okn 실패 $fl (종료 $rc)" | tee -a "$WORK/summary.txt"; fi
done
if [ "$LOOPN" -gt 0 ]; then
  mkdir -p "$WORK/out/loop"; a=0
  while [ $a -lt $LOOPN ]; do b=$((a+20)); [ $b -gt $LOOPN ] && b=$LOOPN
    emu_down; emu_up   # 시험 서버는 오래 돌면 느려져서 20번마다 새로 켬
    reset; ( cd "$WORK/tests" && timeout 300 node demo-loop-firebase.js setup "$WORK/roster_fake.xlsx" "$WORK/t.xlsx" "$WORK/out/loop" >> "$WORK/out/loop-setup.log" 2>&1 )
    ( cd "$WORK/tests" && node -e "const {chromium}=require('playwright');(async()=>{const br=await chromium.launch();const p=await (await br.newContext()).newPage();await p.goto('http://localhost:$WEBP/index.html#/');await p.waitForTimeout(2500);console.log(await p.evaluate(()=>FBAPI.call('saveSettings',{code:'246810',pin:'1357',settings:{qrOn:true}}).then(()=>'qr ok',e=>e.message)));await br.close();})();" >> "$WORK/out/loop-setup.log" 2>&1 )
    ( cd "$WORK/tests" && timeout 3000 node demo-loop-firebase.js run $a $b "$WORK/t.xlsx" "$WORK/out/loop" >> "$WORK/out/loop.log" 2>&1 )
    a=$b; done
  ln=$(grep -c . "$WORK/out/loop/log.jsonl" 2>/dev/null); lok=$(grep -c '"ok":true' "$WORK/out/loop/log.jsonl" 2>/dev/null)
  tot=$((tot+1)); if [ "$lok" != "$LOOPN" ]; then bad=$((bad+1)); st=FAIL; else st=OK; fi
  echo "$st 시연 순서 반복 $LOOPN번 중 통과 $lok (기록 $ln줄)" | tee -a "$WORK/summary.txt"
fi
echo "모두 $tot 묶음 중 실패 $bad" | tee -a "$WORK/summary.txt"
kill $WEBPID 2>/dev/null; pkill -f "project $PROJ\$" 2>/dev/null; pkill -f "websocket_port $WSP" 2>/dev/null
[ $bad -eq 0 ]
}; exit $?
