import { useState } from 'react';
import { Check, Copy, Download, FolderInput, Terminal } from 'lucide-react';
import type { AppletConfig } from '../types/applet';

interface InstallGuideProps {
  config: AppletConfig;
  onDownloadZip: () => void;
}

function CommandBlock({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-[#2d343e] bg-[#111518] p-3.5">
      <pre className="overflow-x-auto font-mono text-xs leading-6 text-[#cde6bf]">
        <code>{command}</code>
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        className="flex shrink-0 items-center gap-1 rounded-md border border-[#2f3640] bg-[#1c2127] px-2.5 py-1.5 text-[11px] font-medium text-[#c8cfd8] transition-colors hover:text-white"
      >
        {copied ? <Check size={12} className="text-[#78c94b]" /> : <Copy size={12} />}
        {copied ? 'Kopyalandı' : 'Kopyala'}
      </button>
    </div>
  );
}

export function InstallGuide({ config, onDownloadZip }: InstallGuideProps) {
  const uuid =
    config.uuid.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '-') || 'mintweather@redmoon37';

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#262c34] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Linux Mint Kurulum Rehberi
          </h1>
          <p className="max-w-2xl text-sm text-[#98a2ae]">
            <span className="font-medium text-white">{config.name}</span> ({uuid}) paketini
            indirip aşağıdaki adımlarla Cinnamon panelinize ekleyebilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          className="flex items-center gap-2 rounded-lg bg-[#69b53f] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5ca335] whitespace-nowrap shrink-0"
        >
          <Download size={14} />
          {uuid}.zip İndir
        </button>
      </div>

      <div className="space-y-4">
        <div className="space-y-3 rounded-xl border border-[#2a3038] bg-[#191d22] p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <Terminal size={16} className="text-[#78c94b]" />
            <h2>01. Arşivi açın ve kurulum betiğini çalıştırın</h2>
          </div>
          <CommandBlock
            command={`cd ~/İndirilenler
unzip ${uuid}.zip
cd ${uuid}
chmod +x install.sh
./install.sh`}
          />
        </div>

        <div className="space-y-3 rounded-xl border border-[#2a3038] bg-[#191d22] p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <FolderInput size={16} className="text-[#78c94b]" />
            <h2>02. Applet’i panele ekleyin</h2>
          </div>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#a6b0bc]">
            <li>
              <strong className="text-white">Sistem Ayarları → Appletler</strong> bölümünü açın.
            </li>
            <li>
              Arama kutusuna <strong className="text-white">{config.name}</strong> yazın.
            </li>
            <li>
              Applet’i seçip <strong className="text-white">+</strong> düğmesiyle panelinize
              ekleyin.
            </li>
            <li>
              Dark sertlik, sağlayıcı, panel biçimi veya dil ayarları için applet’e sağ tıklayıp{' '}
              <strong className="text-white">Yapılandır</strong> menüsünü açabilirsiniz.
            </li>
          </ol>
        </div>

        <div className="space-y-3 rounded-xl border border-[#2a3038] bg-[#191d22] p-5">
          <h2 className="text-sm font-semibold text-white">
            03. Çoklu sağlayıcılar ve otomatik dil
          </h2>
          <p className="text-sm leading-relaxed text-[#a6b0bc]">
            Oluşturulan <code className="font-mono text-xs text-white">applet.js</code> dosyası
            ücretsiz ve API anahtarı gerektirmeyen <strong className="text-white">Open-Meteo</strong>,{' '}
            <strong className="text-white">MET Norway (yr.no)</strong> ve{' '}
            <strong className="text-white">wttr.in</strong> servislerinden paralel veri çekip
            ortalama hesaplar. Konum otomatik modda <strong className="text-white">ipwho.is</strong>{' '}
            → <strong className="text-white">GeoJS</strong> zincirini kullanır. Dil seçimi sistem
            dilini (<code className="font-mono text-xs text-white">GLib.get_language_names</code>)
            otomatik olarak algılar.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-[#2a3038] bg-[#191d22] p-5">
          <h2 className="text-sm font-semibold text-white">
            04. Haritadan konum seçici ve Cinnamon 6.8 sorun giderme
          </h2>
          <p className="text-sm leading-relaxed text-[#a6b0bc]">
            Ayarlar penceresi <strong className="text-white">4 sekme</strong> hâlinde açılır ve{' '}
            <strong className="text-white">Haritadan Konum Seç</strong> düğmesi paket içindeki{' '}
            <code className="font-mono text-xs text-white">map-picker.py</code> betiğini çalıştırır.
            Etkileşimli harita görünümü için gerekirse WebKit2 paketini kurabilirsiniz:
          </p>
          <CommandBlock command="sudo apt install gir1.2-webkit2-4.1" />
          <p className="text-sm leading-relaxed text-[#a6b0bc]">
            Kurulum veya güncelleme sonrası Cinnamon’u yenilemek için{' '}
            <strong className="text-white">Alt + F2</strong> →{' '}
            <code className="font-mono text-xs text-white">r</code> → Enter yapın. Hata kaydı için:
          </p>
          <CommandBlock command="grep -i mintweather ~/.xsession-errors | tail -n 30" />
        </div>
      </div>
    </section>
  );
}
