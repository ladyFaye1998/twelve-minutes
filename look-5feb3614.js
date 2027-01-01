import { open, program } from './files-b6d82525.js'
if (await open) await program('look.js'); else document.getElementById('wait').textContent = 'The link lacks its code: open it whole, as it was sent.'
