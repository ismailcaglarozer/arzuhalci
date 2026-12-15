// Paylaşım: telefonun kendi paylaş menüsü; yoksa panoya kopyala.
import { bildir } from './ortak.js';

export async function paylas({ baslik, metin, imzasiz = false }) {
  const tam = imzasiz ? metin : `${metin}\n\n✒️ Arzuhalci defterimden`;
  if (navigator.share) {
    try {
      await navigator.share({ title: baslik, text: tam });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return; // kullanıcı vazgeçti
    }
  }
  try {
    await navigator.clipboard.writeText(tam);
    bildir('Panoya kopyalandı. İstediğin yere yapıştırabilirsin.');
  } catch {
    prompt('Kopyalayıp paylaş:', tam);
  }
}
