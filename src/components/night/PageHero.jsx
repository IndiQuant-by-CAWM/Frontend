import { Component } from "react";
import { Scene } from "./Scene";

export class PageHero extends Component {
  renderVals() {
    const p = this.props,
      scene = String(p.scene ?? "2"),
      bar = p.bar === true || p.bar === "true";
    return {
      title: p.title ?? "Page title",
      body: p.body ?? "",
      hasBody: !!p.body,
      cta1Text: p.cta1Text ?? "",
      cta1Href: p.cta1Href ?? "https://platform.indiquantresearch.in/register",
      cta2Text: p.cta2Text ?? "",
      cta2Href: p.cta2Href ?? "/faq/",
      hasCta: !!p.cta1Text,
      hasCta2: !!p.cta2Text,
      more: !!(p.body || p.cta1Text),
      scene,
      hasScene: scene !== "none" && !scene.startsWith("bare") && !bar,
      // the words sit where Home puts them for the same scene: beside the shape, above it, or along the line
      cls:
        "ph" +
        (bar
          ? " none bar"
          : scene === "none"
            ? " none"
            : scene === "line" || scene === "bareline"
              ? " line"
              : scene === "4" || scene === "barebeam"
                ? " top beam"
                : scene === "1"
                  ? " top one"
                  : scene === "1.5"
                    ? " far"
                    : ""),
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q nt up">
        <div className={v.cls}>
          {v.hasScene ? (
            <>
              <div className="phs">
                <Scene shot={v.scene} />
              </div>
            </>
          ) : null}
          <div className="in phi">
            <h1>{v.title}</h1>
            {v.more ? (
              <>
                <div className="phb">
                  {v.hasBody ? (
                    <>
                      <p className="lede">{v.body}</p>
                    </>
                  ) : null}
                  {v.hasCta ? (
                    <>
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
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    );
  }
}
