export function NightJournalScene() {
  return (
    <div className="night-scene" aria-hidden="true">
      <i className="night-scene__moon" />
      <i className="night-scene__stars" />
      <i className="night-scene__shelf" />
      <i className="night-scene__books" />
      <i className="night-scene__lamp" />
      <span className="journal-cat night-scene__cat" />
      <span className="journal-cat journal-cat--ash night-scene__cat night-scene__cat--second" />
    </div>
  );
}
