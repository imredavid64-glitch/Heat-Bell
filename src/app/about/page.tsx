import { DEFAULT_PACK, getPack } from "@/lib/heat/rules";

export const metadata = { title: "How it works" };

export default function About() {
  const bd = getPack("BD");
  return (
    <>
      <h1>How Heat Bell works</h1>

      <h2>The pipeline</h2>
      <ol>
        <li>Pull the hourly forecast (temperature, humidity, wind, sunshine) and air quality for the school&rsquo;s location from Open-Meteo.</li>
        <li>For every hour compute the heat index, an estimated wet-bulb globe temperature (WBGT) in shade and in sun, and the US AQI.</li>
        <li>Map each number to a risk level from 0 (low) to 4 (extreme) using published thresholds.</li>
        <li>
          Compare the school&rsquo;s own timetable with the hourly levels. Suggest a concrete change for each outdoor period: move it to the nearest cooler
          slot, keep it indoors, shorten the day, or, for extreme heat in classrooms without cooling, consider closing.
        </li>
        <li>Write the notice in the family&rsquo;s language from fixed templates, so numbers and times are copied, never re-written.</li>
      </ol>

      <h2>Formulae and thresholds</h2>
      <ul>
        <li>Heat index: the US National Weather Service Rothfusz regression, with its low- and high-humidity adjustments.</li>
        <li>Wet-bulb temperature: solved from the psychrometer equation (Magnus saturation vapour pressure), sea-level pressure.</li>
        <li>Shade WBGT = 0.7 × wet bulb + 0.3 × air temperature.</li>
        <li>
          Sun WBGT = shade WBGT + up to 3 °C scaled by sunshine and reduced by wind. <strong>This sun term is our own heuristic, not taken from a paper.</strong>{" "}
          It is why outdoor figures are labelled estimates. Replacing it with the Liljegren model is planned.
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

      <h2>What it is not</h2>
      <ul>
        <li>It is a decision aid for school staff, not a medical or official warning. Local authorities and the school decide.</li>
        <li>WBGT values are estimates from forecast data, not instrument readings. Forecasts and reanalysis can be a degree or two off.</li>
        <li>Demo schools use district-centre coordinates and assumed timetables. Searched places use an assumed school day, shown on the page.</li>
        <li>Non-English notices are machine-drafted templates and have not yet been reviewed by native speakers. Please check before relying on them.</li>
        <li>Thresholds come from adult occupational and sport guidance; children are more vulnerable, so we use the conservative sport-medicine bands.</li>
      </ul>

      <h2>How AI was used</h2>
      <p>
        Claude (Anthropic) wrote most of the code under the team&rsquo;s direction. Every threshold is from a cited source, the physics is covered by tests against
        reference values, and the language model is not in the runtime path: advice is computed by plain, tested functions, so the same inputs always give the same
        advice. See AI_USE.md in the repository.
      </p>

      <h2>Data and credit</h2>
      <p>
        Weather and air-quality data by <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0), non-commercial use. Map tiles &copy; OpenStreetMap
        contributors.
      </p>
    </>
  );
}
