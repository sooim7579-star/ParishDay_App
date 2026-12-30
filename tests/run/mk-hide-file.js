// hide-many 시험용 파일: 있는 번호 2개(101은 출석 있음) + 없는 번호 1개
const ExcelJS=require('exceljs');(async()=>{const wb=new ExcelJS.Workbook();const ws=wb.addWorksheet('숨김');ws.addRow(['개인번호','이름']);
ws.addRow(['2026000000101','신자1']);ws.addRow(['2026000000102','신자2']);ws.addRow(['9999999999999','없는분']);await wb.xlsx.writeFile(process.argv[2]);})();
