import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const riffLogoData = readFile(join(process.cwd(), 'public/icons/riff-icon-remake-192.png'))
    .then((image) => `data:image/png;base64,${image.toString('base64')}`)

export function getRiffLogoData() {
    return riffLogoData
}
