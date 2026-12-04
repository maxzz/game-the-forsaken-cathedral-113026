import { type Game, type Player, type Warden } from "./9-types";

export function playerById(game: Game, id: number): Player {
    const player = game.players.find((candidate) => candidate.id === id);
    if (!player) throw new Error(`Missing player ${id}`);
    return player;
}

export function hostOf(game: Game): Player {
    return game.players.find((player) => player.isHost) ?? playerById(game, game.players[0]?.id ?? 1);
}

export function livingPlayers(game: Game): Player[] {
    return game.players.filter((player) => player.hp > 0);
}

export function activePlayer(game: Game): Player | null {
    if (game.activePlayerId == null) return null;
    return game.players.find((player) => player.id === game.activePlayerId) ?? null;
}

export function updatePlayer(game: Game, id: number, change: (player: Player) => Player): Game {
    return {
        ...game,
        players: game.players.map((player) => (player.id === id ? change(player) : player)),
    };
}

export function updateWarden(game: Game, change: (warden: Warden) => Warden): Game {
    return { ...game, warden: change(game.warden) };
}

export function pushLog(game: Game, line: string): Game {
    return { ...game, log: [...game.log, line] };
}
