const PLATFORMS = "Arduino · Raspberry PI · iOS · Android · Apple TV · Fire TV · Xbox · Samsung TV · LG TV · Web · Desktop, LoC ·";

export default function Marquee() {
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track" id="marquee-track">
        <span>
          <em>Shipped to</em> {PLATFORMS}
        </span>
        <span>
          <em>Shipped to</em> {PLATFORMS}
        </span>
      </div>
    </div>
  );
}
