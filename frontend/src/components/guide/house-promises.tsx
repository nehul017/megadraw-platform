const promises = [
  { title: "Same chance for everyone", text: "Every seat has an equal chance to win. Bigger bids grow the prize pot, not your odds." },
  { title: "Rules before you join", text: "Entry fee, seats, prizes and draw time are always shown before you take a seat." },
  { title: "Results anyone can check", text: "Every finished draw is posted publicly, and your own browser can repeat it." },
  { title: "Take a break any time", text: "Pause your play from your settings for a day, a week or longer." },
];

export function HousePromises() {
  return (
    <section className="casino-panel rounded-xl p-5 sm:p-7">
      <h2 className="type-section">House rules we keep</h2>
      <dl className="mt-4 grid gap-x-12 gap-y-6 sm:grid-cols-2">
        {promises.map(({ title, text }) => (
          <div key={title} className="border-t border-gold/30 pt-4">
            <dt className="text-lg font-bold text-gold-bright">{title}</dt>
            <dd className="mt-1 leading-7 text-mist">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
