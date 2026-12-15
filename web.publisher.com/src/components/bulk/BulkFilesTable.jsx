import { PlatformIconGroup } from '../PlatformIcon'
import { ContentCard, SectionTitle, StatusPill } from '../PageShell'

export default function BulkFilesTable({ rows }) {
  if (!rows?.length) return null

  return (
    <ContentCard className="overflow-hidden">
      <SectionTitle title="Files" description={`${rows.length} in this batch`} />
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-xs">
          <thead>
            <tr className="border-b border-[#2D0000]/10 text-[10px] font-bold uppercase tracking-wide text-[#3a2424]">
              <th className="px-2 py-2 font-bold">File name</th>
              <th className="px-2 py-2 font-bold">Type</th>
              <th className="px-2 py-2 font-bold">Size</th>
              <th className="px-2 py-2 font-bold">Platforms</th>
              <th className="px-2 py-2 font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-[#2D0000]/6 last:border-0">
                <td className="max-w-[14rem] truncate px-2 py-2.5 font-semibold text-[#2D0000]">{row.name}</td>
                <td className="px-2 py-2.5 text-[#3a2424]">{row.type}</td>
                <td className="px-2 py-2.5 tabular-nums text-[#3a2424]">{row.size}</td>
                <td className="px-2 py-2.5">
                  <PlatformIconGroup platforms={row.platforms} size="xs" maxVisible={4} />
                </td>
                <td className="px-2 py-2.5">
                  <StatusPill tone={row.status.tone}>
                    {row.status.percent != null ? `${row.status.label} ${Math.round(row.status.percent)}%` : row.status.label}
                  </StatusPill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ContentCard>
  )
}
