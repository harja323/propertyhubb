const fs = require('fs');
const path = require('path');

function convertToUtf8(dir) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(file => {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      convertToUtf8(fullPath);
    } else if (file.endsWith('.js')) {
      try {
        let content = fs.readFileSync(fullPath);
        // Hapus BOM jika ada, dan paksa baca sebagai UTF-8
        let str = content.toString('utf8').replace(/^\uFEFF/, '');
        // Simpan ulang sebagai UTF-8 murni
        fs.writeFileSync(fullPath, str, 'utf8');
        console.log(`✅ Fixed: ${fullPath}`);
      } catch (e) {
        console.error(`❌ Gagal: ${fullPath}`, e.message);
      }
    }
  });
}

console.log('Memperbaiki file di folder src dan public/js...');
convertToUtf8('./src');
convertToUtf8('./public/js');
console.log('🎉 Selesai! Semua file sudah UTF-8.');