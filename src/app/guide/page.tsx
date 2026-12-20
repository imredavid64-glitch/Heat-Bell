import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Heat illness guide" };

export default function GuidePage() {
  return (
    <>
      <div className="sectionhead">
        <h1>Heat illness: what to look for, what to do</h1>
        <p className="muted">A one-page reference for teachers and school staff. It summarises public health guidance. It is not medical advice.</p>
      </div>

      <section className="banner b4" role="alert">
        <strong>Emergency.</strong> A hot, confused, collapsing or unresponsive child may have heatstroke. Call your local emergency number now. Move them to shade,
        cool them with water on the skin and a fan while you wait.
      </section>

      <div className="grid">
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Heat exhaustion</h2>
          <p className="muted small">Act quickly. It can progress to heatstroke.</p>
          <ul>
            <li>Heavy sweating, pale or clammy skin</li>
            <li>Headache, dizziness, nausea</li>
            <li>Muscle cramps, unusual tiredness or weakness</li>
            <li>Fast pulse, fast breathing, thirst</li>
          </ul>
          <h3>What to do</h3>
          <ol>
            <li>Stop activity. Move to a cool place or shade.</li>
            <li>Loosen or remove extra clothing.</li>
            <li>Sip cool water. Cool the skin with wet cloths, a fan or a cool shower.</li>
            <li>Stay with them. If they are not better in about 30 minutes, or get worse, get medical help.</li>
          </ol>
        </section>

        <section className="card">
          <h2 style={{ marginTop: 0 }}>Heatstroke</h2>
          <p className="muted small">A medical emergency.</p>
          <ul>
            <li>Very high temperature, hot and dry or sweaty skin</li>
            <li>Confusion, strange behaviour, slurred speech</li>
            <li>Fits (seizures), collapse or loss of consciousness</li>
            <li>No improvement after about 30 minutes of cooling</li>
          </ul>
          <h3>What to do</h3>
          <ol>
            <li>Call the emergency number.</li>
            <li>Move them out of the heat. Lay them down, raise the legs if possible.</li>
            <li>Cool as fast as you can: wet the skin, fan, ice packs at neck, armpits and groin.</li>
            <li>Give water only if they are fully awake and can swallow.</li>
          </ol>
        </section>
      </div>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Before the day starts</h2>
        <ul>
          <li>Check Heat Bell for the school and move strenuous activity to the coolest hours or indoors when it says so.</li>
          <li>Make water available and let children drink without asking.</li>
          <li>Plan shade for outdoor periods and keep break times short in the heat.</li>
          <li>Younger children, children with asthma, heart or kidney conditions, and anyone on certain medicines are at higher risk.</li>
          <li>Hot weather often comes with poor air. If air quality is unhealthy, indoor is the safer choice for exertion too.</li>
        </ul>
        <p>
          <Link className="btn" href="/">
            Check a school
          </Link>
        </p>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Sources</h2>
        <ul>
          <li>
            <a href="https://www.nhs.uk/conditions/heat-exhaustion-heatstroke/" rel="noopener noreferrer" target="_blank">
              NHS: Heat exhaustion and heatstroke
            </a>
          </li>
          <li>
            <a href="https://www.cdc.gov/niosh/heat-stress/about/illnesses.html" rel="noopener noreferrer" target="_blank">
              CDC / NIOSH: Heat-related illnesses
            </a>
          </li>
        </ul>
        <p className="muted small" style={{ marginBottom: 0 }}>
          Follow your school&apos;s own health policy and your local emergency guidance. This page was written from these public summaries and is not a substitute
          for first-aid training.
        </p>
      </section>
    </>
  );
}
