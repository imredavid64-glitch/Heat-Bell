import { DEFAULT_PACK, getPack } from "@/lib/heat/rules";

export const metadata = { title: "How it works" };

export default function About() {
  const bd = getPack("BD");
  return (
    <>
      <div className="sectionhead">
        <div>
          <h1 style={{ marginBottom: ".2rem" }}>How Heat Bell works</h1>
          <p className="muted" style={{ margin: 0 }}>
            Pick any school on Earth. Heat Bell reads the hourly forecast and air quality and tells the school what to change today: move PE earlier, keep recess indoors,
            shorten the day, or close.
          </p>
        </div>
      </div>

      <section className="card" aria-labelledby="pipeline">
        <h2 id="pipeline" style={{ marginTop: 0 }}>
          The pipeline
        </h2>
        <ol>
          <li>Pull the hourly forecast (temperature, humidity, wind, sunshine) and air quality for the school&rsquo;s location from Open-Meteo.</li>
          <li>For every hour compute the heat index, the wet-bulb globe temperature (WBGT) in shade (indoors) and in sun (outdoors), and the US AQI.</li>
          <li>Map each number to a risk level from 0 (low) to 4 (extreme) using published thresholds.</li>
          <li>
            Compare the school&rsquo;s own timetable with the hourly levels. Suggest a concrete change for each outdoor period: move it to the nearest cooler
            slot, keep it indoors, shorten the day, or, for extreme heat in classrooms without cooling, consider closing.
          </li>
          <li>Write the notice in the family&rsquo;s language from fixed templates, so numbers and times are copied, never re-written.</li>
        </ol>
      </section>

      <section className="card" aria-labelledby="formulae">
        <h2 id="formulae" style={{ marginTop: 0 }}>
          Formulae and thresholds
        </h2>
        <ul>
          <li>Heat index: the US National Weather Service Rothfusz regression, with its low- and high-humidity adjustments.</li>
          <li>Wet-bulb temperature: solved from the psychrometer equation (Magnus saturation vapour pressure), sea-level pressure.</li>
          <li>Shade WBGT, used for indoor classrooms, = 0.7 × wet bulb + 0.3 × air temperature.</li>
          <li>
            Outdoor WBGT in the sun uses the <strong>Liljegren et al. (2008)</strong> model: the natural wet bulb and a black globe are each solved from their energy balance
            (radiation, convection, evaporation) and combined as 0.7 × natural wet bulb + 0.2 × globe + 0.1 × air temperature. Inputs are temperature, humidity, forecast
            shortwave radiation, the sun position for the school location and hour, the direct-beam share of that radiation (Erbs et al. 1982) and 10 m wind brought down to 2 m.
            Our TypeScript port is tested against the ECMWF thermofeel implementation. If a point has no sun position or the solver fails, a simpler labelled heuristic is used instead.
          </li>
          <li>
            Default WBGT bands {DEFAULT_PACK.wbgtBandsC.map((c) => c.toFixed(1)).join(" / ")} °C, heat index bands{" "}
            {DEFAULT_PACK.heatIndexBandsC.map((c) => c.toFixed(0)).join(" / ")} °C, AQI bands {DEFAULT_PACK.aqiBands.join(" / ")}. Thresholds live in data
            files with their sources, and no language model ever picks a number.
          </li>
        </ul>
        <p>Sources behind the default rule pack:</p>
        <ul>
          {DEFAULT_PACK.sources.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p>
          Country packs: <strong>{bd.name}</strong> adds the national air-temperature trigger as a reference line only, so the app shows when the single-number
          rule and the heat-stress picture disagree.
        </p>
      </section>

      <section className="card" aria-labelledby="not">
        <h2 id="not" style={{ marginTop: 0 }}>
          What it is not
        </h2>
        <ul>
          <li>It is a decision aid for school staff, not a medical or official warning. Local authorities and the school decide.</li>
          <li>WBGT values are estimates from forecast data, not instrument readings. Forecasts and reanalysis can be a degree or two off.</li>
          <li>Demo schools use district-centre coordinates and assumed timetables. Searched places use an assumed school day, shown on the page.</li>
          <li>Non-English notices are machine-drafted templates and have not yet been reviewed by native speakers. Please check before relying on them.</li>
          <li>Thresholds come from adult occupational and sport guidance; children are more vulnerable, so we use the conservative sport-medicine bands.</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="ai">
        <h2 id="ai" style={{ marginTop: 0 }}>
          How AI was used
        </h2>
        <p>
          Claude (Anthropic) wrote most of the code under the team&rsquo;s direction. Every threshold is from a cited source, the physics is covered by tests against
          reference values, and the language model is not in the runtime path: advice is computed by plain, tested functions, so the same inputs always give the same
          advice. See AI_USE.md in the repository.
        </p>
      </section>

      <section className="card" aria-labelledby="data">
        <h2 id="data" style={{ marginTop: 0 }}>
          Data and credit
        </h2>
        <p>
          Weather and air-quality data by <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0), non-commercial use. Map tiles &copy; OpenStreetMap
          contributors.
        </p>
      </section>
    </>
  );
}
