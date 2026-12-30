# 전체 시험 한 번에 (tests/run)

실제 서버·실제 명단은 쓰지 않아요. 이 기기 안의 Firebase 시험 서버(에뮬레이터)와 가짜 명단만 씁니다.

```
bash tests/run/run-all.sh                # 결과: /tmp/pd-runall/summary.txt
LOOPN=100 bash tests/run/run-all.sh      # 시연 순서 반복 횟수 바꾸기(기본 20)
SUITES="qr-self find-me" LOOPN=0 bash tests/run/run-all.sh   # 일부만
WEBP=8866 FSP=8280 AUTHP=9299 HUBP=4710 LOGP=4810 WSP=9152 PROJ=demo-parish3 bash tests/run/run-all.sh  # 다른 시험과 포트 안 겹치게
```

- 필요한 것: node, playwright(크롬), 인터넷(npm으로 firebase-tools·exceljs 설치). 없으면 스크립트가 설치.
- 묶음마다 시험 서버 자료를 비우고 시작. 마지막 줄 `모두 N 묶음 중 실패 M`.
- fixtures/: 시험용 가짜 이름표 그림·가짜 명단(실제 사람 아님).
- mk-loop-files.js: 실제와 같은 모양의 가짜 명단 3,999명(이름은 만든 것).
