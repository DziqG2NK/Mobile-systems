import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AnimalSprite, DamageHit } from '../components/AnimalSprite';
import { HealthBar } from '../components/HealthBar';
import { getOpponent } from '../db/database';
import { useGame } from '../state/GameContext';
import { useLeaveGuard } from '../state/LeaveGuard';

type Fighter = { name: string; health: number; maxHealth: number };
type Attack = { name: string; damage: number };
type Turn = 'player' | 'enemy';
type BattleState = {
  player: Fighter;
  enemy: Fighter;
  turn: Turn;
  lastEnemyAttack: Attack | null;
  // Ostatnie trafienie w zwierzaka (nowe id przy każdym ciosie) - steruje efektem "-X" nad sprite'em.
  playerHit: DamageHit | null;
};

const SPRITE_SIZE = 150;

const ATTACKS: Attack[] = [
  { name: 'Attack 1', damage: 10 },
  { name: 'Attack 2', damage: 15 },
  { name: 'Attack 3', damage: 20 },
  { name: 'Attack 4', damage: 30 },
];

// Ataki przeciwnika. Żeby dodać kolejny, wystarczy dopisać wpis do tej listy.
const ENEMY_ATTACKS: Attack[] = [{ name: 'Enemy attack', damage: 20 }];

// Opóźnienie przed odpowiedzią przeciwnika (ms), żeby gracz zdążył zobaczyć swój cios.
const ENEMY_TURN_DELAY_MS = 900;

// Jedyne miejsce, w którym przeciwnik wybiera atak. Teraz losuje z listy,
// później można tu wstawić dowolną logikę (np. zależną od zdrowia).
function pickEnemyAttack(_enemy: Fighter, _player: Fighter): Attack {
  return ENEMY_ATTACKS[Math.floor(Math.random() * ENEMY_ATTACKS.length)];
}

function applyDamage(fighter: Fighter, amount: number): Fighter {
  return { ...fighter, health: Math.max(0, fighter.health - amount) };
}

export function BattleScreen() {
  const { animal } = useGame();
  const db = useSQLiteContext();
  const navigation = useNavigation();
  const guardRef = useLeaveGuard();

  const [battle, setBattle] = useState<BattleState | null>(null);
  const [starting, setStarting] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const pendingRef = useRef<(() => void) | null>(null);
  const sessionRef = useRef(0);

  useFocusEffect(
    useCallback(() => {
      return () => {
        sessionRef.current += 1;
        setBattle(null);
        setStarting(false);
        setConfirmVisible(false);
        pendingRef.current = null;
      };
    }, [])
  );

  const startBattle = async () => {
    if (!animal || starting) return;
    setStarting(true);
    const session = sessionRef.current;

    const opponent = await getOpponent(db, 1);
    if (session !== sessionRef.current) return;

    setStarting(false);
    if (!opponent) return;

    setBattle({
      player: { name: animal.name, health: animal.health, maxHealth: animal.health },
      enemy: { name: opponent.name, health: opponent.health, maxHealth: opponent.health },
      turn: 'player',
      lastEnemyAttack: null,
      playerHit: null,
    });
  };

  // Atak gracza: zadaje obrażenia przeciwnikowi i oddaje turę.
  const playerAttack = (attack: Attack) => {
    setBattle((prev) => {
      if (!prev || prev.turn !== 'player') return prev;
      if (prev.player.health === 0 || prev.enemy.health === 0) return prev;
      return {
        ...prev,
        enemy: applyDamage(prev.enemy, attack.damage),
        turn: 'enemy',
      };
    });
  };

  const finished = battle !== null && (battle.player.health === 0 || battle.enemy.health === 0);
  const fighting = battle !== null && !finished; // tylko wtedy pytamy o ucieczkę
  const enemyTurn = fighting && battle.turn === 'enemy';

  // Tura przeciwnika: po krótkiej chwili sam wybiera atak i uderza.
  useEffect(() => {
    if (!enemyTurn) return;

    const id = setTimeout(() => {
      setBattle((prev) => {
        if (!prev || prev.turn !== 'enemy') return prev;
        if (prev.player.health === 0 || prev.enemy.health === 0) return prev;
        const attack = pickEnemyAttack(prev.enemy, prev.player);
        return {
          ...prev,
          player: applyDamage(prev.player, attack.damage),
          turn: 'player',
          lastEnemyAttack: attack,
          playerHit: { id: (prev.playerHit?.id ?? 0) + 1, amount: attack.damage },
        };
      });
    }, ENEMY_TURN_DELAY_MS);

    return () => clearTimeout(id);
  }, [enemyTurn]);

  const askToLeave = useCallback((proceed: () => void) => {
    pendingRef.current = proceed;
    setConfirmVisible(true);
  }, []);

  useEffect(() => {
    if (!fighting) return;

    guardRef.current = askToLeave;
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      askToLeave(() => navigation.goBack());
      return true;
    });

    return () => {
      guardRef.current = null;
      backSub.remove();
    };
  }, [fighting, askToLeave, guardRef, navigation]);

  const confirmLeave = () => {
    const proceed = pendingRef.current;
    pendingRef.current = null;
    setConfirmVisible(false);
    proceed?.();
  };

  const stay = () => {
    pendingRef.current = null;
    setConfirmVisible(false);
  };

  if (!battle) {
    return (
      <View style={styles.idle}>
        {starting ? (
          <ActivityIndicator />
        ) : (
          <Pressable
            onPress={startBattle}
            style={({ pressed }) => [styles.fightBox, pressed && styles.fightBoxPressed]}
          >
            <Text style={styles.fightText}>Fight!</Text>
          </Pressable>
        )}
      </View>
    );
  }

  const playerWon = battle.enemy.health === 0;
  const attacksDisabled = finished || battle.turn !== 'player';

  return (
    <View style={styles.screen}>
      <View style={styles.bars}>
        <View style={styles.half}>
          <HealthBar unit={battle.player} maxHealth={battle.player.maxHealth} side="left" />
        </View>
        <View style={styles.half}>
          <HealthBar unit={battle.enemy} maxHealth={battle.enemy.maxHealth} side="right" />
        </View>
      </View>

      <View style={styles.arena}>
        <View style={styles.stage}>
          <AnimalSprite
            size={SPRITE_SIZE}
            sleepEnabled={false}
            interactive={false}
            damageHit={battle.playerHit}
          />
        </View>
        {/* Prawa strona: miejsce na przeciwnika */}
        <View style={styles.stage} />
      </View>

      <View style={styles.info}>
        <Text style={styles.title}>Battle is HERE!</Text>

        {finished ? (
          <Text style={styles.title}>{playerWon ? 'Victory!' : 'You lost...'}</Text>
        ) : (
          <Text style={styles.subtitle}>
            {battle.turn === 'player' ? 'Your turn' : `${battle.enemy.name} is attacking...`}
          </Text>
        )}

        {battle.lastEnemyAttack && (
          <Text style={styles.log}>
            {battle.enemy.name} used {battle.lastEnemyAttack.name} (-{battle.lastEnemyAttack.damage} HP)
          </Text>
        )}
      </View>

      {/* Dolny panel z atakami */}
      <View style={styles.panel}>
        {ATTACKS.map((attack) => (
          <Pressable
            key={attack.name}
            disabled={attacksDisabled}
            onPress={() => playerAttack(attack)}
            style={({ pressed }) => [
              styles.attackTile,
              pressed && styles.attackTilePressed,
              attacksDisabled && styles.attackTileDisabled,
            ]}
          >
            <Text style={styles.attackText}>{attack.name}</Text>
          </Pressable>
        ))}
      </View>

      <Modal transparent animationType="fade" visible={confirmVisible} onRequestClose={stay}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogText}>Are you sure you want to chicken out?</Text>
            <View style={styles.dialogButtons}>
              <Pressable style={[styles.dialogButton, styles.noButton]} onPress={stay}>
                <Text style={styles.noText}>No</Text>
              </Pressable>
              <Pressable style={[styles.dialogButton, styles.yesButton]} onPress={confirmLeave}>
                <Text style={styles.yesText}>Yes</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },

  // "Fight!"
  idle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fightBox: {
    backgroundColor: '#1e1e2e',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 56,
  },
  fightBoxPressed: { opacity: 0.8 },
  fightText: { color: 'white', fontSize: 28, fontWeight: '700' },

  // Walka
  bars: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingTop: 8,
    gap: 8,
  },
  half: { flex: 1 },
  arena: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  info: { alignItems: 'center', gap: 8, paddingVertical: 12 },
  title: { fontSize: 20, fontWeight: '600' },
  subtitle: { fontSize: 16, fontWeight: '500' },
  log: { fontSize: 14, color: '#6b6b7b' },

  panel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 12,
    margin: 8,
    backgroundColor: '#c9c9d3',
    borderRadius: 12,
  },
  attackTile: {
    flexBasis: '45%',
    flexGrow: 1,
    paddingVertical: 24,
    alignItems: 'center',
    backgroundColor: '#1e1e2e',
    borderRadius: 8,
  },
  attackTilePressed: { opacity: 0.8 },
  attackTileDisabled: { opacity: 0.4 },
  attackText: { color: 'white', fontSize: 18, fontWeight: '600' },

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialog: { backgroundColor: 'white', borderRadius: 16, padding: 24, width: '80%', gap: 20 },
  dialogText: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  dialogButtons: { flexDirection: 'row', gap: 12 },
  dialogButton: { flex: 1, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  noButton: { backgroundColor: '#e6e6ee' },
  noText: { fontWeight: '600', color: '#1e1e2e' },
  yesButton: { backgroundColor: '#e5484d' },
  yesText: { fontWeight: '600', color: 'white' },
});