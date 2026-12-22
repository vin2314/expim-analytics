import { MARKETPLACE_LABEL, MARKETPLACE_SHORT } from "../domain/money";
import type { Marketplace } from "../domain/types";

export function MarketplaceMark({
  marketplace,
  short = true,
}: {
  marketplace: Marketplace;
  short?: boolean;
}) {
  return (
    <span className="mp">
      <span className={`dot ${marketplace}`} />
      {short ? MARKETPLACE_SHORT[marketplace] : MARKETPLACE_LABEL[marketplace]}
    </span>
  );
}
