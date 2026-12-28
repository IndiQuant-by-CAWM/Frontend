import { Component } from "react";

export class ClosingBand extends Component {
  renderVals() {
    const p = this.props;
    return {
      title: p.title ?? "Next round closes 09:00 IST.",
      body: p.body ?? "",
      hasBody: !!p.body,
      note: p.note ?? "",
      hasNote: !!p.note,
      cta1Text: p.cta1Text ?? "Become a contributor",
      cta1Href: p.cta1Href ?? "https://platform.indiquantresearch.in/register",
      cta2Text: p.cta2Text ?? "",
      cta2Href: p.cta2Href ?? "/faq/",
      hasCta2: !!p.cta2Text,
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q nt">
        <section className="in cb">
          <h2>{v.title}</h2>
          {v.hasBody ? (
            <>
              <p className="lede">{v.body}</p>
            </>
          ) : null}
          <div className="acts">
            <a className="btn" href={v.cta1Href}>
              {v.cta1Text}
            </a>
            {v.hasCta2 ? (
              <>
                <a className="btn g" href={v.cta2Href}>
                  {v.cta2Text}
                </a>
              </>
            ) : null}
          </div>
          {v.hasNote ? (
            <>
              <p className="cbn">{v.note}</p>
            </>
          ) : null}
        </section>
      </div>
    );
  }
}
