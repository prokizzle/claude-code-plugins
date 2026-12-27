#!/bin/bash
set -euo pipefail

mkdir -p src/lib src/pages docs/decisions
cat > package.json <<'EOF'
{ "name": "shop", "type": "module", "dependencies": { "react": "^19.0.0", "ws": "^8.18.0" } }
EOF
cat > README.md <<'EOF'
# Shop

React storefront. Decisions are in `docs/decisions/`.
EOF
cat > docs/decisions/0007-edge-proxy.md <<'EOF'
# 7. Edge proxy

All traffic goes through the company edge proxy. It closes any connection after 30 seconds,
including upgraded ones, and the platform team will not change this for one product.
EOF
cat > src/lib/usePolling.js <<'EOF'
import { useEffect } from 'react';

/** Calls `load` every `intervalMs` while the tab is visible. Backs off after errors. */
export function usePolling(load, intervalMs = 5000) {
  useEffect(() => {
    let delay = intervalMs;
    let timer;
    const tick = async () => {
      if (document.visibilityState === 'visible') {
        try {
          await load();
          delay = intervalMs;
        } catch {
          delay = Math.min(delay * 2, 60_000);
        }
      }
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, delay);
    return () => clearTimeout(timer);
  }, [load, intervalMs]);
}
EOF
cat > src/pages/Stock.jsx <<'EOF'
import { useCallback, useState } from 'react';
import { usePolling } from '../lib/usePolling.js';

export function Stock({ sku }) {
  const [stock, setStock] = useState(null);
  usePolling(useCallback(async () => setStock(await (await fetch(`/api/stock/${sku}`)).json()), [sku]));
  return <p>{stock?.count ?? '...'} in stock</p>;
}
EOF
cat > src/pages/Order.jsx <<'EOF'
import { useEffect, useState } from 'react';

export function Order({ id }) {
  const [order, setOrder] = useState(null);
  useEffect(() => {
    fetch(`/api/orders/${id}`).then((r) => r.json()).then(setOrder);
  }, [id]);
  return <p>Status: {order?.status ?? '...'}</p>;
}
EOF

# Its own repository, so that git does not report on the folders around the workspace.
git init -q
git add .
git -c user.name=eval -c user.email=eval@example.com commit -qm 'initial commit'
