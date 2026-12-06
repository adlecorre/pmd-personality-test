import styles from './Screens.module.css';

export function Credits() {
  return (
    <footer className={styles.credits}>
      <p>
        Fan project, not affiliated with Nintendo, Creatures, Game Freak, Spike Chunsoft or The
        Pokémon Company. Pokémon names are trademarks of their owners.
      </p>
      <p>
        Font: PKMN Mystery Dungeon (Extended) by N0tHumqn, Open Font License. Questions from the
        Pokémon Mystery Dungeon games, via the Pokémon Wiki.
      </p>
    </footer>
  );
}
