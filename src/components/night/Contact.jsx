import { Component } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { PageHero } from "./PageHero";
import { WorldMap } from "./WorldMap";

export class Contact extends Component {
  componentDidMount() {
    this.timer = setInterval(() => this.forceUpdate(), 20000);
    this.forceUpdate();
  }
  componentWillUnmount() {
    clearInterval(this.timer);
  }
  renderVals() {
    // empty until mounted: the page is built once and read at any hour
    const at = (timeZone) =>
      !this.timer
        ? ""
        : new Intl.DateTimeFormat("en-GB", {
            timeZone,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          }).format(new Date());
    return {
      us: at("America/New_York"),
      ind: at("Asia/Kolkata"),
      mail: () => {
        const v = (id) => (document.getElementById(id) || {}).value || "";
        window.open(
          "mailto:office@indiquantresearch.in?subject=" +
            encodeURIComponent(v("c-subject")) +
            "&body=" +
            encodeURIComponent(v("c-message") + "\n\n" + v("c-name") + "\n" + v("c-email")),
        );
      },
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div>
        <div style={{ position: "relative", zIndex: "2" }}>
          <Header active="contact" tone="night" />
        </div>
        <main id="content">
          <PageHero
            scene="none"
            title="Write to us."
            body="We read every message. Contributor questions are usually answered in the FAQ."
          />
          <div className="q nt">
            <section className="in sec two">
              <div className="ct">
                <h2>
                  office@
                  <wbr />
                  indiquantresearch.in
                </h2>
              </div>
              <form className="f">
                <div className="cg">
                  <div>
                    <label htmlFor="c-name">Name</label>
                    <input id="c-name" name="name" autoComplete="name" />
                  </div>
                  <div>
                    <label htmlFor="c-email">Email</label>
                    <input id="c-email" name="email" type="email" autoComplete="email" />
                  </div>
                </div>
                <div>
                  <label htmlFor="c-subject">Subject</label>
                  <input id="c-subject" name="subject" />
                </div>
                <div>
                  <label htmlFor="c-message">Message</label>
                  <textarea id="c-message" name="message" rows={6}></textarea>
                </div>
                <div>
                  <button type="button" className="btn" onClick={v.mail}>
                    Write the email
                  </button>
                  <p className="hint">Opens a draft in your mail app.</p>
                </div>
              </form>
            </section>
            <section className="in of">
              <h2>Two offices.</h2>
              <WorldMap tone="dark" />
              <dl className="oo">
                <div>
                  <dt>Newark, Delaware</dt>
                  <dd className="num">{v.us}</dd>
                  <dd className="mute">IndiQuant Inc., registered office</dd>
                </div>
                <div>
                  <dt>Navi Mumbai, India</dt>
                  <dd className="num">{v.ind}</dd>
                  <dd className="mute">Research desk</dd>
                </div>
              </dl>
            </section>
          </div>
        </main>
        <Footer tone="film" />
      </div>
    );
  }
}
