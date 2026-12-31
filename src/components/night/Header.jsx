import { Component } from "react";

export class Header extends Component {
  constructor(props) {
    super(props);
    this.state = { open: false };
  }
  renderVals() {
    const active = this.props.active ?? "home",
      open = this.state.open;
    const list = [
      ["how", "How it works", "/how-it-works/"],
      ["contributors", "Contributors", "/contributors/"],
      ["learn", "Learn", "/learn/"],
      ["rankings", "Rankings", "/leaderboard/"],
      ["investors", "Investors", "/investors/"],
      ["about", "About", "/about/"],
      ["faq", "FAQ", "/faq/"],
    ];
    return {
      links: list.map(([id, text, f]) => ({
        text,
        href: f,
        current: id === active ? "page" : "false",
      })),
      hcls:
        this.props.tone === "deep"
          ? "h dk"
          : this.props.tone === "clear"
            ? "h dk cl"
            : this.props.tone === "night"
              ? "h dk nh"
              : "h",
      open,
      expanded: open ? "true" : "false",
      menuLabel: open ? "Close" : "Menu",
      toggle: () => this.setState({ open: !open }),
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q">
        <header className={v.hcls}>
          <div className="in hr">
            <a className="hb iqm" href="/" aria-label="IndiQuant home">
              <svg viewBox="2 4 92 92" aria-hidden="true">
                <rect x="4" y="28" width="11" height="48" fill="currentColor" />
                <circle
                  cx="9.5"
                  cy="14.5"
                  r="5.2"
                  fill="var(--hb)"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <circle cx="48" cy="52" r="19" fill="none" stroke="currentColor" strokeWidth="10" />
                <rect x="61" y="28" width="11" height="66" fill="currentColor" />
                <rect x="61" y="83" width="29" height="11" fill="currentColor" />
                <g className="iqp" fill="none" stroke="#f7b916">
                  <circle className="iqp0" cx="9.5" cy="14.5" r="5.2" strokeWidth="4" />
                  <path className="iqp1" pathLength="100" d="M9.5 28V76" strokeWidth="11" />
                  <path
                    className="iqp2"
                    pathLength="100"
                    d="M67 52A19 19 0 1 0 29 52A19 19 0 1 0 67 52"
                    strokeWidth="10"
                  />
                  <path className="iqp3" pathLength="100" d="M66.5 28V88.5H90" strokeWidth="11" />
                </g>
              </svg>
              <span>IndiQuant</span>
            </a>
            <nav className="hn" aria-label="Main">
              {v.links.map((l, i) => (
                <a key={i} href={l.href} aria-current={l.current}>
                  {l.text}
                </a>
              ))}
            </nav>
            <div className="hc">
              <a className="hs" href="https://platform.indiquantresearch.in/login">
                Sign in
              </a>
              <a className="btn" href="https://platform.indiquantresearch.in/register">
                Become a contributor
              </a>
            </div>
            <button
              type="button"
              className="hm"
              aria-expanded={v.expanded}
              aria-controls="q-menu"
              onClick={v.toggle}
            >
              {v.menuLabel}
            </button>
          </div>
          {v.open ? (
            <>
              <div className="hp" id="q-menu">
                <nav className="in" aria-label="Menu">
                  {v.links.map((l, i) => (
                    <a key={i} href={l.href} aria-current={l.current}>
                      {l.text}
                    </a>
                  ))}
                  <a href="https://platform.indiquantresearch.in/login">Sign in</a>
                  <div className="acts">
                    <a className="btn m" href="https://platform.indiquantresearch.in/register">
                      Become a contributor
                    </a>
                  </div>
                </nav>
              </div>
            </>
          ) : null}
        </header>
      </div>
    );
  }
}
