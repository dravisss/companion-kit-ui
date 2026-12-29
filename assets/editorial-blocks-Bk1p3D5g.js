const n=`.site .live-box .sample:has(> .ed-block) {
  width: min(100%, 660px);
  padding: 0;
  background: var(--ck-panel);
  color: var(--ck-ink);
}
.ed-block {
  --ed-edge: color-mix(in srgb, var(--ck-ink) 14%, var(--ck-panel));
  container: edition / inline-size;
  font: 14px/1.48 var(--ck-font, system-ui);
  text-align: left;
  color: var(--ck-ink);
  background: var(--ck-panel);
  border-radius: var(--ck-radius);
  min-width: 0;
  overflow-wrap: anywhere;
}
.ed-block .ed-head,
.ed-block .ed-inspect,
.ed-block .ed-receipt,
.ed-block .ed-proof,
.ed-block .ed-copy {
  padding: clamp(14px, 4cqi, 26px);
}
.ed-block .ed-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid var(--ed-edge);
  padding-block: 14px;
  color: var(--ck-muted);
  font-size: 12px;
}
.ed-head span:first-child {
  font-weight: 650;
  color: var(--ck-ink);
  letter-spacing: 0.025em;
}
.ed-block .ed-copy,
.ed-block .ed-proof {
  display: grid;
  grid-template-columns: clamp(82px, 23cqi, 140px) minmax(0, 1fr);
  align-items: center;
  gap: clamp(15px, 4cqi, 26px);
}
.ed-block .ed-plate {
  display: block;
  width: 100%;
  height: auto;
  flex: none;
  border-radius: 2px;
}
.ed-block .ed-copy blockquote {
  font:
    400 clamp(21px, 4.7cqi, 30px)/1.16 Georgia,
    serif;
  letter-spacing: -0.025em;
  margin: 9px 0 0;
  text-wrap: pretty;
  color: var(--ck-ink);
}
.ed-block .ed-nav,
.ed-block .ed-inspect a {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font: 600 13px/1.4 var(--ck-font, system-ui);
  min-height: 32px;
  border-radius: 6px;
  background: none;
  color: var(--ck-ink);
  border: none;
  padding: 3px 6px;
  margin-left: -6px;
  text-decoration: none;
  cursor: pointer;
  max-width: 100%;
  flex-wrap: wrap;
}
.ed-block .ed-nav:disabled {
  opacity: 0.55;
  cursor: default;
}
.ed-nav span {
  font-weight: 450;
  font-variant-numeric: tabular-nums;
  color: var(--ck-muted);
}
.ed-block .ed-nav:enabled:hover,
.ed-block .ed-inspect a:hover {
  background: var(--ck-soft);
}
.ed-block :is(.ed-nav, .ed-inspect, .ed-inspect a):focus-visible {
  outline: 2px solid var(--ck-ink);
  outline-offset: -2px;
}
.ed-block.ed-write {
  padding: 0 0 clamp(7px, 2cqi, 15px);
}
.ed-write > .ck-composer {
  margin: 0 clamp(7px, 2cqi, 15px);
  width: auto;
}
.ed-block .ed-receipt,
.ed-block .ed-inspect {
  border-top: 1px solid var(--ed-edge);
  padding-block: 15px;
}
.ed-block :is(.ed-inspect, .ed-receipt) p {
  margin: 5px 0;
  color: var(--ck-ink);
  font: inherit;
}
.ed-block .ed-receipt strong {
  display: flex;
  align-items: center;
  gap: 5px;
}
.ed-block .ed-receipt small,
.ed-block .ed-proof span {
  color: var(--ck-muted);
  font-size: 13px;
}
.ed-block .ed-proof {
  grid-template-columns: 58px minmax(0, 1fr);
  gap: 14px;
  padding-block: 16px;
}
.ed-proof strong {
  display: block;
  letter-spacing: -0.035em;
  font-size: clamp(18px, 4cqi, 25px);
  line-height: 1.25;
  margin-bottom: 3px;
}
.ed-block.ed-swarm > .ck-work {
  width: 100%;
  max-width: none;
  box-shadow: none;
  border: 0;
  border-radius: 0;
  border-top: 1px solid var(--ed-edge);
}
.ed-block.ed-library > .ck-results {
  width: 100%;
  max-width: none;
}
.ed-block .ed-file {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.ed-block .ed-file > span {
  min-width: 0;
}
.ed-block .ed-file span span {
  display: block;
  font-size: 13px;
  margin-top: 3px;
}
.ed-library .ck-results button .ed-file .ed-plate {
  height: auto;
  width: 48px;
}
.ed-library [data-variant="compact"] button .ed-file .ed-plate {
  width: 32px;
}
.ed-block.ed-library .ed-copy {
  padding: 4px 0 10px;
}
.ed-block.ed-library .ed-copy blockquote {
  border: 0;
  padding: 0;
  font-size: clamp(18px, 4cqi, 23px);
}
@container edition (min-width:505px) {
  .ed-library > .ck-results:not([data-variant="compact"]) > .ck-r-scroll {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(136px, 1fr));
    max-height: none;
    gap: 6px;
  }
  .ed-library
    > .ck-results:not([data-variant="compact"])
    .ck-r-file:has(.ed-file) {
    align-items: start;
    position: relative;
    gap: 0;
    border: 0;
  }
  .ed-library > .ck-results:not([data-variant="compact"]) .ed-file {
    display: grid;
    align-items: start;
    justify-items: center;
    text-align: center;
    gap: 10px;
  }
  .ed-library > .ck-results:not([data-variant="compact"]) .ed-file .ed-plate {
    width: min(100%, 152px);
    height: auto;
  }
  .ed-library
    > .ck-results:not([data-variant="compact"])
    .ck-r-file:has(.ed-file)
    > svg {
    display: none;
  }
}
@container edition (max-width:390px) {
  .ed-block .ed-copy {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    position: relative;
  }
  .ed-copy .ed-plate {
    position: absolute;
    top: 14px;
    left: 14px;
    width: 42px;
  }
  .ed-copy .ed-nav,
  .ed-copy > div > strong {
    display: flex;
    min-height: 52px;
    align-items: center;
    margin-left: 50px;
    padding-inline: 3px;
  }
  .ed-library .ed-copy .ed-plate {
    top: 4px;
    left: 0;
  }
  .ed-block .ed-head {
    font-size: 11px;
    flex-wrap: wrap;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .ed-block .ed-nav svg,
  .ed-block .ed-file .ed-plate {
    transition: transform 0.18s ease-out;
  }
  .ed-block .ed-copy .ed-nav:hover svg {
    transform: translateX(2px);
  }
  .ed-block .ck-r-file:hover .ed-plate {
    transform: translateY(-2px);
  }
}

.ed-source .snippet pre {
  max-height: min(460px, 60vh);
  overflow: auto;
}

.ed-library-note { padding: 10px 14px; margin: 8px 0; border-left: 2px solid var(--ed-edge); font-size: 13px; }
.ed-library > .ck-results:has(> [data-result="ArtifactViewer"]) > .ck-r-scroll { display: block; max-height: 13rem; overflow: auto; }
.ed-library > .ck-results:has(> [data-result="ArtifactViewer"]) .ed-file { display: flex; text-align: left; }
.ed-library > .ck-results:has(> [data-result="ArtifactViewer"]) .ed-file .ed-plate { width: 36px; }

.ed-library > .ck-results:not([data-variant="compact"]):has(> .ck-r-return) > .ck-r-scroll { display: none; }
.ed-library .ck-r-md { font-family: Georgia, serif; font-size:clamp(17px,3cqi,19px); line-height:1.65; }
.ed-library .ck-r-md h3 { font-family:Georgia,serif; font-weight:500; font-size:clamp(29px,6cqi,41px); }
.ed-library .ck-r-md h4 { font-family:var(--ck-font,system-ui); }
.ed-discuss { display:grid; gap:10px; padding:16px; border-top:1px solid var(--ed-edge); }
.ed-discuss textarea { padding:12px; min-height:86px; width:100%; font:inherit; color:inherit; background:transparent; border:1px solid var(--ed-edge); border-radius:10px; resize:vertical; }
.ed-discuss > button { justify-self:end; }
.ed-discuss .ed-head { flex-wrap:wrap; }
.ed-discuss p { margin:6px 0 6px auto; width:fit-content; max-width:90%; background:var(--ed-edge); padding:9px 14px; border-radius:14px; white-space:pre-wrap; }
.ed-library .ed-compare { padding: 0 16px 14px; }
.ed-library .ed-compare summary { padding: 10px 2px; font-weight: 580; cursor:pointer; }
`;export{n as default};
