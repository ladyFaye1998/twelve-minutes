import { open, program } from './files-b6d82525.js'
if (await open) await program('booth.js'); else document.getElementById('why').textContent = 'Ссылка неполная. Откройте её целиком, как она была прислана.'
