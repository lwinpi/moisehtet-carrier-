import {
  ArrowRight,
  BadgeCheck,
  Check,
  Cloud,
  Command,
  Globe2,
  LockKeyhole,
  Orbit,
  PhoneCall,
  RadioTower,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wifi,
  Zap,
} from "lucide-react";

const features = [
  {
    emoji: "📡",
    icon: RadioTower,
    eyebrow: "Signal without borders",
    title: "One number. Any good internet path.",
    copy: "Wi-Fi, fiber, cellular, or satellite — OrbitLine follows the strongest permitted route without changing your identity.",
    tone: "violet",
  },
  {
    emoji: "🔐",
    icon: ShieldCheck,
    eyebrow: "Private by posture",
    title: "Credentials stay short-lived.",
    copy: "No long-lived provider key belongs in the browser. Sensitive session details clear when the experience ends.",
    tone: "mint",
  },
  {
    emoji: "✨",
    icon: Sparkles,
    eyebrow: "Quietly futuristic",
    title: "Cloud calling without the clutter.",
    copy: "A focused communications layer for calls, messages, and voicemail — expressive enough to feel new, calm enough to trust.",
    tone: "peach",
  },
] as const;

const testimonials = [
  {
    quote: "The first phone concept that makes satellite feel like a path — not a personality.",
    name: "Maya Chen",
    role: "Field researcher · composite persona",
    tone: "rainbow",
  },
  {
    quote: "It feels less like switching carriers and more like finally owning the address people use to reach me.",
    name: "Jon Bell",
    role: "Independent operator · composite persona",
    tone: "purple",
  },
  {
    quote: "The terminal-level clarity is the magic: route visible, identity steady, zero telecom theater.",
    name: "Anika Rao",
    role: "Systems designer · composite persona",
    tone: "lime",
  },
] as const;

const tiers = [
  {
    name: "Signal",
    price: "$0",
    cadence: "concept access",
    description: "For exploring the OrbitLine idea.",
    features: ["One cloud number concept", "Network-readiness view", "Session-only data"],
    cta: "Join the signal list",
  },
  {
    name: "Relay",
    price: "$12",
    cadence: "per month · illustrative",
    description: "For people who move between networks.",
    features: ["Everything in Signal", "Priority route insights", "Voicemail workspace", "Private beta queue"],
    cta: "Choose Relay",
    featured: true,
  },
  {
    name: "Orbit",
    price: "$29",
    cadence: "per month · illustrative",
    description: "For teams operating at the edge.",
    features: ["Everything in Relay", "Shared line concepts", "Policy controls", "Launch support"],
    cta: "Talk about Orbit",
  },
] as const;

export default function Home() {
  return (
    <main className="marketing-shell">
      <div className="ambient-art" aria-hidden="true">
        <span className="orb orb--one" />
        <span className="orb orb--two" />
        <span className="orb orb--three" />
        <span className="spark spark--one">✦</span>
        <span className="spark spark--two">✧</span>
        <span className="spark spark--three">✦</span>
      </div>

      <nav className="site-nav" aria-label="Primary navigation">
        <a className="wordmark" href="#top" aria-label="OrbitLine home">
          <span className="wordmark__mark"><Orbit size={21} /></span>
          <span>OrbitLine</span>
        </a>
        <div className="site-nav__links">
          <a href="#features">Features</a>
          <a href="#proof">Signals</a>
          <a href="#pricing">Pricing</a>
        </div>
        <a className="mini-cta" href="#pricing">
          Find your orbit <ArrowRight size={15} />
        </a>
      </nav>

      <section className="hero" id="top">
        <div className="hero__copy">
          <div className="eyebrow-pill">
            <Sparkles size={15} />
            Private internet calling — reimagined
          </div>
          <h1>
            Your number,
            <span className="rainbow-type"> untethered.</span>
          </h1>
          <p className="hero__lede">
            OrbitLine is a cloud phone concept that keeps one identity moving
            across every permitted internet path — including satellite Wi-Fi.
          </p>
          <div className="hero__actions">
            <a className="button button--primary" href="#features">
              Explore the orbit <ArrowRight className="arrow-nudge" size={18} />
            </a>
            <a className="button button--ghost" href="#terminal">
              <Terminal size={17} /> Read the signal
            </a>
          </div>
          <div className="hero__proofline">
            <span><BadgeCheck size={16} /> No API keys in the browser</span>
            <span><Globe2 size={16} /> Path-neutral by design</span>
          </div>
        </div>

        <div className="hero-bento" aria-label="OrbitLine system concept">
          <article className="glass-tile glass-tile--signal">
            <div className="tile-topline">
              <span className="live-dot" /> SYSTEM CONCEPT
              <Wifi size={17} />
            </div>
            <strong>Best path,<br />same identity.</strong>
            <div className="signal-bars" aria-hidden="true">
              <i /><i /><i /><i /><i />
            </div>
          </article>
          <article className="glass-tile glass-tile--number">
            <PhoneCall size={23} />
            <span>YOUR CLOUD NUMBER</span>
            <strong>+1 · ORBIT · LINE</strong>
            <small>Portable identity layer</small>
          </article>
          <article className="glass-tile glass-tile--privacy">
            <LockKeyhole size={22} />
            <strong>Session private</strong>
            <small>Short-lived token · memory only</small>
          </article>
          <article className="glass-tile glass-tile--route">
            <Cloud size={22} />
            <div>
              <span>ACTIVE ROUTE</span>
              <strong>Satellite Wi-Fi</strong>
            </div>
            <span className="route-pill">48 ms</span>
          </article>
          <span className="hero-bento__spark"><Sparkles size={24} /></span>
        </div>
      </section>

      <div className="signal-marquee" aria-label="OrbitLine qualities">
        <span>ONE NUMBER</span><i>✦</i><span>ANY INTERNET PATH</span><i>✦</i>
        <span>PRIVATE BY POSTURE</span><i>✦</i><span>DESIGNED FOR THE EDGE</span>
      </div>

      <section className="section section--features" id="features">
        <div className="section-heading">
          <span className="section-kicker"><Zap size={15} /> THE SIGNAL STACK</span>
          <h2>It’s not another phone app —<br />it’s your number, untethered.</h2>
          <p>Three ideas, one sharp point of view: identity should outlast the network beneath it.</p>
        </div>
        <div className="feature-grid">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article className={`feature-card feature-card--${feature.tone}`} key={feature.title}>
                <div className="feature-card__top">
                  <span className="emoji-badge" aria-hidden="true">{feature.emoji}</span>
                  <Icon size={22} />
                </div>
                <span className="feature-card__eyebrow">{feature.eyebrow}</span>
                <h3>{feature.title}</h3>
                <p>{feature.copy}</p>
                <a href="#pricing">Go further <ArrowRight size={15} /></a>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section bento-section" aria-labelledby="bento-title">
        <div className="bento-grid">
          <article className="bento-card bento-card--manifesto">
            <span className="section-kicker"><Orbit size={15} /> ONE IDENTITY LAYER</span>
            <h2 id="bento-title">Built to stay calm when the network gets weird.</h2>
            <p>
              OrbitLine separates who you are from how packets travel. The result
              is a phone concept that feels more resilient — and less carrier-shaped.
            </p>
            <div className="mini-metrics">
              <span><strong>01</strong> identity</span>
              <span><strong>∞</strong> permitted paths</span>
              <span><strong>00</strong> browser API keys</span>
            </div>
          </article>

          <article className="bento-card bento-card--terminal" id="terminal">
            <header>
              <span className="window-dots"><i /><i /><i /></span>
              orbitline — status
              <Command size={15} />
            </header>
            <pre><code><span className="terminal-prompt">$</span> orbitline status{"\n"}{"\n"}<span className="terminal-key">identity</span>  portable_number{"\n"}<span className="terminal-key">route</span>     best_available{"\n"}<span className="terminal-key">privacy</span>   short_lived_token{"\n"}<span className="terminal-key">result</span>    <span className="terminal-ready">ready ✦</span></code></pre>
          </article>

          <article className="bento-card bento-card--coverage">
            <Globe2 size={24} />
            <strong>Earth is the coverage map.</strong>
            <p>Where permitted internet works, the OrbitLine concept has a path to explore.</p>
            <div className="coverage-orbit" aria-hidden="true"><i /><i /><i /></div>
          </article>

          <article className="bento-card bento-card--promise">
            <Sparkles size={21} />
            <span>THE PROMISE</span>
            <strong>Less carrier theater.<br />More connection clarity.</strong>
          </article>
        </div>
      </section>

      <section className="section proof-section" id="proof">
        <div className="section-heading section-heading--split">
          <div>
            <span className="section-kicker"><Sparkles size={15} /> ILLUSTRATIVE SIGNALS</span>
            <h2>What future users might say.</h2>
          </div>
          <p>These are clearly labeled composite personas — not real endorsements.</p>
        </div>
        <div className="testimonial-grid">
          {testimonials.map((testimonial) => (
            <figure className={`testimonial testimonial--${testimonial.tone}`} key={testimonial.name}>
              <Sparkles size={18} />
              <blockquote>“{testimonial.quote}”</blockquote>
              <figcaption>
                <span className="avatar-orb" aria-hidden="true">{testimonial.name.charAt(0)}</span>
                <span><strong>{testimonial.name}</strong><small>{testimonial.role}</small></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="section pricing-section" id="pricing">
        <div className="section-heading section-heading--center">
          <span className="section-kicker"><Sparkles size={15} /> CONCEPT PRICING</span>
          <h2>Pick a place in the orbit.</h2>
          <p>Illustrative tiers for the product direction — no purchase or live service is available.</p>
        </div>
        <div className="pricing-grid">
          {tiers.map((tier) => (
            <article className={`price-card${tier.featured ? " price-card--featured" : ""}`} key={tier.name}>
              {tier.featured && <span className="popular-pill"><Sparkles size={13} /> MOST MAGNETIC</span>}
              <span className="price-card__name">{tier.name}</span>
              <div className="price"><strong>{tier.price}</strong><span>{tier.cadence}</span></div>
              <p>{tier.description}</p>
              <ul>
                {tier.features.map((feature) => <li key={feature}><Check size={16} /> {feature}</li>)}
              </ul>
              <a className={`button ${tier.featured ? "button--primary" : "button--ghost"}`} href="mailto:hello@orbitline.example?subject=OrbitLine%20interest">
                {tier.cta} <ArrowRight className="arrow-nudge" size={17} />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="closing-cta">
        <div>
          <span className="section-kicker"><Sparkles size={15} /> KEEP YOUR NUMBER IN MOTION</span>
          <h2>Still a phone number.<br /><span>Finally not stuck.</span></h2>
        </div>
        <a className="button button--ink" href="mailto:hello@orbitline.example?subject=OrbitLine%20private%20beta">
          Join the private orbit <ArrowRight className="arrow-nudge" size={19} />
        </a>
      </section>

      <footer className="site-footer">
        <a className="wordmark" href="#top"><span className="wordmark__mark"><Orbit size={19} /></span><span>OrbitLine</span></a>
        <p>Private product concept — no emergency calling or live service.</p>
        <span>© 2026 OrbitLine</span>
      </footer>
    </main>
  );
}
