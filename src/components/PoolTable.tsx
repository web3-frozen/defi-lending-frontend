import { useState } from "react";
import type { Filters, Pool, SortField, SortOrder } from "../types";
import { chainLabel, formatPct, formatUSD } from "../lib/format";

interface PoolTableProps {
  pools: Pool[];
  sortBy: SortField;
  order: SortOrder;
  onToggleSort: (field: SortField) => void;
  onClearFilters?: () => void;
  canClear?: boolean;
  filters?: Filters;
}

function SortMark({ active, order }: { active: boolean; order: SortOrder }) {
  if (!active) return null;
  return (
    <span className="sort-icon" aria-hidden="true">
      {order === "desc" ? "\u2193" : "\u2191"}
    </span>
  );
}

function SortHeader({
  field,
  label,
  hint,
  numeric,
  sortBy,
  order,
  onToggleSort,
}: {
  field: SortField;
  label: string;
  hint?: string;
  numeric?: boolean;
  sortBy: SortField;
  order: SortOrder;
  onToggleSort: (field: SortField) => void;
}) {
  const active = sortBy === field;
  return (
    <th aria-sort={active ? (order === "asc" ? "ascending" : "descending") : "none"} className={numeric ? "num" : undefined}>
      <button type="button" className={numeric ? "sort-button num" : "sort-button"} onClick={() => onToggleSort(field)}>
        <span className="sort-line">
          <span>{label}</span>
          <SortMark active={active} order={order} />
        </span>
        {hint && <span className="col-hint">{hint}</span>}
      </button>
    </th>
  );
}

function RateCell({
  base,
  reward,
  total,
  kind,
  average,
  noBorrow = false,
}: {
  base: number | null;
  reward: number | null;
  total: number;
  kind: "supply" | "borrow";
  average?: number | null;
  noBorrow?: boolean;
}) {
  const averageNote =
    average == null ? null : <span className="rate-note">30D avg {formatPct(average)}</span>;
  const known = base != null || reward != null;
  if (!known) {
    const label =
      kind === "borrow"
        ? noBorrow
          ? "No borrow market for this vault"
          : "Borrow rate not reported"
        : `${formatPct(total)}, breakdown not reported`;
    return (
      <td className="number rate" aria-label={label}>
        {kind === "borrow" ? (
          <span className="rate-missing">{"\u2014"}</span>
        ) : (
          <>
            <span className="rate-total">{formatPct(total)}</span>
            <span className="rate-note">Breakdown not reported</span>
          </>
        )}
        {averageNote}
      </td>
    );
  }

  const baseValue = base ?? 0;
  const rewardValue = reward ?? 0;
  const operator = kind === "supply" ? "+" : "\u2212";
  const paid = kind === "borrow" && total < -0.005;
  const label =
    kind === "supply"
      ? `${formatPct(baseValue)} base plus ${formatPct(rewardValue)} reward, total ${formatPct(total)}`
      : `${formatPct(baseValue)} interest minus ${formatPct(rewardValue)} reward, total ${formatPct(total)}${paid ? ", paid to borrow" : ""}`;

  return (
    <td className="number rate" aria-label={label}>
      <span className="rate-eq">
        <span>{formatPct(baseValue)}</span>
        <span className="rate-op" aria-hidden="true">{` ${operator} `}</span>
        <span>{formatPct(rewardValue)}</span>
        <span className="rate-op" aria-hidden="true"> = </span>
        <span className="rate-total">{formatPct(total)}</span>
      </span>
      {paid && <span className="rate-note">Paid to borrow</span>}
      {averageNote}
    </td>
  );
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatCampaignDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

function CampaignNote({ pool }: { pool: Pool }) {
  if (!pool.campaign) return null;
  const { campaign } = pool;
  const ends = formatCampaignDate(campaign.endsAt);
  const reward = campaign.reward ?? campaign.name;
  const title = [
    `${campaign.provider}: ${campaign.name}`,
    reward,
    campaign.minimum ? `Minimum ${campaign.minimum}` : "",
    ends ? `Ends ${ends} UTC` : "",
    "Limited-time rewards are paid separately and are not included in the base APY.",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <a
      className="campaign-note"
      href={campaign.url}
      target="_blank"
      rel="noreferrer"
      title={title}
      aria-label={`${campaign.provider} ${campaign.name} campaign: ${reward}, ends ${ends}`}
    >
      <span className="campaign-badge">{campaign.provider}</span> {reward}
      {ends ? ` · ends ${ends}` : ""}
    </a>
  );
}

function ProtocolCell({ pool }: { pool: Pool }) {
  const name = pool.protocolName ?? pool.project;
  const poolUrl = `https://defillama.com/yields/pool/${encodeURIComponent(pool.id)}`;

  return (
    <td className="project">
      <a
        href={poolUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`${name} ${pool.symbol} pool on DeFiLlama`}
      >
        {name}
      </a>
      {pool.market && <span className="market-note">{pool.market}</span>}
      <CampaignNote pool={pool} />
      {(pool.protocolUrl || pool.protocolTwitter || pool.protocolGithub) && (
        <span className="protocol-links">
          {pool.protocolUrl && (
            <a
              href={pool.protocolUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`${name} official site`}
            >
              Site
            </a>
          )}
          {pool.protocolTwitter && (
            <a
              href={pool.protocolTwitter}
              target="_blank"
              rel="noreferrer"
              aria-label={`${name} on X`}
            >
              X
            </a>
          )}
          {pool.protocolGithub && (
            <a
              href={pool.protocolGithub}
              target="_blank"
              rel="noreferrer"
              aria-label={`${name} on GitHub`}
            >
              GitHub
            </a>
          )}
        </span>
      )}
    </td>
  );
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function rateValue(value: number | null): string {
  return value == null ? "\u2014" : formatPct(value);
}

function filterSummary(filters?: Filters): string {
  if (!filters) return "";
  const parts: string[] = [];
  if (filters.chain) parts.push(`chain=${filters.chain}`);
  if (filters.symbols.length > 0) parts.push(`assets=${filters.symbols.join(", ")}`);
  if (filters.assetClass) parts.push(`stablecoins=${filters.assetClass}`);
  if (filters.kind) parts.push(`product=${filters.kind}`);
  if (filters.minTvl > 0) parts.push(`minTVL=${formatUSD(filters.minTvl)}`);
  parts.push(`sort=${filters.sortBy} ${filters.order}`);
  parts.push(`rows=${filters.limit}`);
  return parts.join("; ");
}

function toMarkdown(pools: Pool[], filters?: Filters): string {
  const lines = [
    "# DeFi lending rates",
    "",
    `Filters: ${filterSummary(filters) || "none"}`,
    `Rows: ${pools.length}`,
    "",
    "| # | Protocol | Asset | Chain | TVL | Supply base | Supply reward | Supply total | 30D avg APY | Borrow interest | Borrow reward | Borrow total | LTV | Market | Type | Campaign |",
    "| ---: | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |",
  ];

  pools.forEach((pool, index) => {
    const protocol = escapeCell(pool.protocolName ?? pool.project);
    const asset = escapeCell(pool.assetLabel ?? pool.symbol);
    const poolUrl = `https://defillama.com/yields/pool/${encodeURIComponent(pool.id)}`;
    const protocolCell = [
      `[${protocol}](${poolUrl})`,
      pool.protocolUrl ? `[Site](${pool.protocolUrl})` : "",
      pool.protocolTwitter ? `[X](${pool.protocolTwitter})` : "",
      pool.protocolGithub ? `[GitHub](${pool.protocolGithub})` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const campaign = pool.campaign
      ? `${pool.campaign.provider} ${pool.campaign.name}${pool.campaign.reward ? `; ${pool.campaign.reward}` : ""}; ends ${formatCampaignDate(pool.campaign.endsAt)} (${pool.campaign.url})`
      : "";
    const borrowTotal =
      pool.apyBaseBorrow == null && pool.apyRewardBorrow == null
        ? "\u2014"
        : formatPct(pool.apyBorrow);

    lines.push(
      `| ${index + 1} | ${protocolCell} | ${asset} | ${escapeCell(chainLabel(pool.chain))} | ${formatUSD(pool.tvl)} | ${rateValue(pool.apyBase)} | ${rateValue(pool.apyReward)} | ${formatPct(pool.apy)} | ${rateValue(pool.apyMean30d ?? null)} | ${rateValue(pool.apyBaseBorrow)} | ${rateValue(pool.apyRewardBorrow)} | ${borrowTotal} | ${pool.ltv > 0 ? formatPct(pool.ltv * 100) : "\u2014"} | ${escapeCell(pool.market ?? "")} | ${pool.kind ?? "lending"} | ${escapeCell(campaign)} |`
    );
  });

  return `${lines.join("\n")}\n`;
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

export function PoolTable({
  pools,
  sortBy,
  order,
  onToggleSort,
  onClearFilters,
  canClear = false,
  filters,
}: PoolTableProps) {
  const [copied, setCopied] = useState(false);

  if (pools.length === 0) {
    return (
      <div className="empty-state" role="status">
        <p>{canClear ? "No lending pools match these filters." : "No lending pools are available right now."}</p>
        {canClear && onClearFilters && (
          <button type="button" className="text-button" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="table-block">
      <div className="table-actions">
        <button
          type="button"
          className="copy-table-button"
          onClick={async () => {
            await copyText(toMarkdown(pools, filters));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          }}
        >
          {copied ? "Copied" : "Copy table"}
        </button>
      </div>
      <div className="table-container">
        <table className="pool-table">
          <thead>
            <tr>
              <th className="rank">#</th>
              <th>Protocol</th>
              <th>Asset</th>
              <th>Chain</th>
              <SortHeader field="tvl" label="TVL" numeric sortBy={sortBy} order={order} onToggleSort={onToggleSort} />
              <SortHeader
                field="apy"
                label="Supply"
                hint="base + reward"
                numeric
                sortBy={sortBy}
                order={order}
                onToggleSort={onToggleSort}
              />
              <SortHeader
                field="apyBorrow"
                label="Borrow"
                hint={"interest \u2212 reward"}
                numeric
                sortBy={sortBy}
                order={order}
                onToggleSort={onToggleSort}
              />
              <SortHeader field="ltv" label="LTV" numeric sortBy={sortBy} order={order} onToggleSort={onToggleSort} />
            </tr>
          </thead>
          <tbody>
            {pools.map((pool, idx) => (
              <tr key={pool.id}>
                <td className="rank">{idx + 1}</td>
                <ProtocolCell pool={pool} />
                <td className="symbol">
                  {pool.assetLabel ?? pool.symbol}
                  {pool.stablecoin && <span className="stable-mark">Stable</span>}
                  {pool.kind === "vault" && <span className="vault-mark">Vault</span>}
                </td>
                <td>{chainLabel(pool.chain)}</td>
                <td className="number">{formatUSD(pool.tvl)}</td>
                <RateCell
                  base={pool.apyBase}
                  reward={pool.apyReward}
                  total={pool.apy}
                  kind="supply"
                  average={pool.apyMean30d}
                />
                <RateCell
                  base={pool.apyBaseBorrow}
                  reward={pool.apyRewardBorrow}
                  total={pool.apyBorrow}
                  kind="borrow"
                  noBorrow={pool.kind === "vault"}
                />
                <td className="number">{pool.ltv > 0 ? formatPct(pool.ltv * 100) : "\u2014"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
