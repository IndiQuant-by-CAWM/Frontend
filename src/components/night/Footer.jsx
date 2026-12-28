import { Component } from "react";

export class Footer extends Component {
  renderVals() {
    return { cls: this.props.tone === "film" ? "on d night" : "on d" };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q">
        <footer className={v.cls}>
          <div className="in zm">
            <div className="z1">
              <div className="zs">
                <p className="iqm iqf">
                  <svg viewBox="2 4 92 92" aria-hidden="true">
                    <rect x="4" y="28" width="11" height="48" fill="currentColor" />
                    <circle
                      cx="9.5"
                      cy="14.5"
                      r="5.2"
                      fill="#030d0a"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <circle
                      cx="48"
                      cy="52"
                      r="19"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="10"
                    />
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
                      <path
                        className="iqp3"
                        pathLength="100"
                        d="M66.5 28V88.5H90"
                        strokeWidth="11"
                      />
                    </g>
                  </svg>
                  <span>IndiQuant</span>
                </p>
                <p className="zl">A signal aggregator for financial firms, in India and beyond.</p>
              </div>
              <nav aria-label="Footer">
                <div>
                  <h3>Research</h3>
                  <a href="/how-it-works/">How it works</a>
                  <a href="/contributors/">Contributors</a>
                  <a href="/leaderboard/">Rankings</a>
                  <a href="/faq/">FAQ</a>
                </div>
                <div>
                  <h3>Company</h3>
                  <a href="/about/">About</a>
                  <a href="/investors/">Investors</a>
                  <a href="/careers/">Careers</a>
                  <a href="/contact/">Contact</a>
                </div>
                <div>
                  <h3>Account</h3>
                  <a href="https://platform.indiquantresearch.in/register">Register</a>
                  <a href="https://platform.indiquantresearch.in/login">Sign in</a>
                </div>
              </nav>
            </div>
            <div className="z2">
              <div>
                <h3>United States</h3>
                <p>
                  IndiQuant Inc.
                  <br />
                  Newark, Delaware
                </p>
              </div>
              <div className="z5">
                <div>
                  <h3>India</h3>
                  <p>Navi Mumbai</p>
                </div>
                <div>
                  <h3>Write to us</h3>
                  <p>
                    <a href="mailto:office@indiquantresearch.in">office@indiquantresearch.in</a>
                  </p>
                </div>
              </div>
            </div>
            <div className="z3">
              <p>Ranked #2 Top Company in Research, F6S, August 2026</p>
              <p>Not investment advice.</p>
              <p className="z4">
                <span>© 2026 IndiQuant Inc.</span>
                <a href="https://platform.indiquantresearch.in/legal/privacy">Privacy</a>
                <a href="https://platform.indiquantresearch.in/legal/terms">Terms</a>
                <a href="https://platform.indiquantresearch.in/legal/grievance">Grievances</a>
              </p>
            </div>
          </div>
        </footer>
      </div>
    );
  }
}
