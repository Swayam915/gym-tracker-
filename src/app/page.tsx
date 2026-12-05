import Link from "next/link";

export default async function Landing() {
  return (
    <>
      <style>{`
        :root {
          --r: #f5b642;
        }
        
        * {
          box-sizing: border-box;
          margin: 0;
        }
        
        body {
          background: #0c0c0d;
          color: #f5f5f5;
          font: 16px/1.5 ui-sans-serif, system-ui, sans-serif;
          overflow-x: hidden;
        }
        
        .w {
          max-width: 1100px;
          margin: auto;
          padding: 0 20px;
        }
        
        nav {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 18px 0;
        }
        
        .logo {
          font: 800 28px 'Barlow Condensed', Impact;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        
        .logo b {
          color: var(--r);
        }
        
        .row {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        
        .b {
          display: inline-block;
          padding: 13px 24px;
          border: 2px solid #f5f5f5;
          color: #f5f5f5;
          text-decoration: none;
          font: 800 16px 'Barlow Condensed', Impact;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          cursor: pointer;
        }
        
        .p {
          background: var(--r);
          border-color: var(--r);
          color: #0c0c0d;
        }
        
        .hero {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 40px;
          align-items: center;
          padding: 44px 0 70px;
        }
        
        h1 {
          font: 800 clamp(60px, 10.5vw, 132px) / 0.85 'Barlow Condensed', Impact;
          text-transform: uppercase;
        }
        
        h1 s {
          text-decoration: none;
          position: relative;
          display: inline-block;
          color: #fff;
        }
        
        h1 s:after {
          content: '';
          position: absolute;
          left: -2%;
          right: -2%;
          top: 46%;
          height: 0.14em;
          background: var(--r);
          transform: skewY(-3deg);
        }
        
        h1 em {
          font-style: normal;
          color: var(--r);
        }
        
        .lead {
          color: #a3a3a8;
          font-size: 19px;
          max-width: 28em;
          margin: 22px 0 26px;
        }
        
        .plate {
          position: relative;
          width: min(80vw, 340px);
          aspect-ratio: 1;
          margin: auto;
          border-radius: 50%;
          background: radial-gradient(circle, #0c0c0d 0 10%, #bbb 10% 12%, transparent 12%), repeating-radial-gradient(circle, var(--r) 0 5px, #dba02a 5px 10px);
          border: 8px solid #222;
          box-shadow: inset 0 0 0 14px #b9801a, 0 0 80px #f5b64244;
          display: grid;
          place-items: center;
          animation: s 30s linear infinite;
        }
        
        @keyframes s {
          to {
            transform: rotate(360deg);
          }
        }
        
        .plate span {
          position: absolute;
          color: #0c0c0d;
          font: 800 130px 'Barlow Condensed';
          opacity: 0.92;
          letter-spacing: -0.04em;
        }
        
        .phone {
          width: 290px;
          margin: 0 auto 64px;
          background: #11161c;
          border: 1px solid #ffffff1a;
          border-radius: 38px;
          padding: 22px 16px;
          box-shadow: 0 30px 80px rgba(245, 182, 66, 0.14);
          transform: rotate(3deg);
        }
        
        .phone h3 {
          font: 800 26px 'Barlow Condensed', Impact;
          text-transform: uppercase;
          margin-bottom: 10px;
        }
        
        .ex {
          border-top: 1px solid #ffffff1a;
          padding: 12px 0;
          font-size: 14px;
        }
        
        .ex span {
          display: block;
          color: #9aa3af;
          font-size: 13px;
        }
        
        .set {
          display: flex;
          justify-content: space-between;
          margin-top: 6px;
        }
        
        .ok {
          color: var(--r);
        }
        
        .add {
          margin-top: 10px;
          text-align: center;
          background: var(--r);
          color: #0c0c0d;
          border-radius: 12px;
          padding: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        
        .cols {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
          padding-bottom: 60px;
        }
        
        .col {
          border-top: 4px solid var(--r);
          padding-top: 14px;
        }
        
        .col h2 {
          font: 800 32px 'Barlow Condensed';
          text-transform: uppercase;
        }
        
        .col p {
          color: #a3a3a8;
          margin-top: 6px;
        }
        
        @media (max-width: 760px) {
          .hero, .cols {
            grid-template-columns: 1fr;
          }
        }
        
        @media (prefers-reduced-motion: reduce) {
          * {
            animation: none !important;
          }
        }
      `}</style>

      <div className="w">
        <nav>
          <span className="logo">Iron<b>log</b></span>
          <span className="row">
            <Link href="/login" className="b">Log in</Link>
            <Link href="/signup" className="b p">Sign up</Link>
          </span>
        </nav>

        <section className="hero">
          <div>
            <h1>Load the bar. <s>Log</s> <em>the lift.</em></h1>
            <p className="lead">Every set becomes volume, records and body-weight trends, built for the gym floor.</p>
            <div className="row">
              <Link href="/signup" className="b p">Start tracking free</Link>
              <Link href="/login" className="b">I have an account</Link>
            </div>
          </div>
          <div className="plate" aria-hidden="true"><span>25</span></div>
        </section>

        <div className="phone" aria-label="Sample workout">
          <h3>Push day</h3>
          <div className="ex">
            Bench Press
            <span>Target 4 × 6–8</span>
            <div className="set">
              <span>1 · 80 kg × 8</span>
              <b className="ok">✓</b>
            </div>
            <div className="set">
              <span>2 · 80 kg × 7</span>
              <b className="ok">✓</b>
            </div>
            <div className="set">
              <span>3 · 82.5 kg × 6</span>
              <b className="ok">✓</b>
            </div>
          </div>
          <div className="ex">
            Overhead Press
            <span>Target 3 × 8–10</span>
          </div>
          <div className="add">+ Add set</div>
        </div>

        <section className="cols">
          <div className="col">
            <h2>Log in seconds</h2>
            <p>Routine day, sets, save.</p>
          </div>
          <div className="col">
            <h2>Routines that fit</h2>
            <p>PPL, Bro Split or custom.</p>
          </div>
          <div className="col">
            <h2>Records, automatic</h2>
            <p>Every PR flagged for you.</p>
          </div>
        </section>
      </div>
    </>
  );
}
