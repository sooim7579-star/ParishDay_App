// 시연 반복 시험용 가짜 파일: 실제와 같은 모양의 명단 3,999명(생년월일·세례명 없음) + 테스트 한 명
const ExcelJS=require('exceljs');(async()=>{const [,,OLD,T]=process.argv;
let wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('명단');ws.addRow(['null','개인번호','성명','성별','교적번호\n(사업자등록번호)','비고']);
const fam='김이박최정강조윤장임한오서신권황안송류전'.split(''),giv='민서준현지수영호성진우희경숙순자철';
for(let i=0;i<3999;i++){const z=1+i%8,b=1+(i>>3)%9;ws.addRow(['',String(2202800000000+i*7+1),fam[i%fam.length]+giv[(i*3)%giv.length]+giv[(i*7+2)%giv.length],i%2?'남':'여',`01${String(z).padStart(2,'0')}-${String(b).padStart(2,'0')}-${String(i%200).padStart(3,'0')}`,'']);}
await wb.xlsx.writeFile(OLD);
wb=new ExcelJS.Workbook();ws=wb.addWorksheet('테스트');ws.addRow(['개인번호','이름','생년월일','구역','반','단체']);ws.addRow(['9999000000001','테스트','2000-01-01','1구역','1반','체나콜로']);await wb.xlsx.writeFile(T);})();
