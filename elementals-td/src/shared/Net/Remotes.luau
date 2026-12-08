--!strict
-- Network contract. The server creates these under ReplicatedStorage.Remotes at boot;
-- clients only ever WaitForChild them. Payload shapes are documented in docs/ARCHITECTURE.md §Net.
--
-- Client -> server payloads are NEVER trusted: SecurityService type-checks every field and
-- rate-limits every remote before anything reaches LobbyService/MatchService.
local Remotes = {}

Remotes.FOLDER = "Remotes"

-- RemoteEvents, client -> server
Remotes.C2S = table.freeze({
	LobbyJoinBox = "LobbyJoinBox", -- (boxId: number)
	LobbyLeaveBox = "LobbyLeaveBox", -- ()
	LobbyStart = "LobbyStart", -- () host only
	LobbyStartSolo = "LobbyStartSolo", -- ({ ai: number (0..9), difficulty: string })
	MatchCommand = "MatchCommand", -- ({ seq: number, type: string, ... })  see Match.command
	MatchPostChoice = "MatchPostChoice", -- ("rematch" | "newMatch" | "lobby" | "spectate")
	ClientReady = "ClientReady", -- ()
})

-- RemoteEvents, server -> client (reliable)
Remotes.S2C = table.freeze({
	LobbyState = "LobbyState", -- ({ boxes: { BoxState } })
	MatchInit = "MatchInit", -- ({ matchId, you, slots: { [playerId]: slot }, players: PublicState[], firstWaveAt })
	MatchEvents = "MatchEvents", -- ({ Event })  batched per server tick
	MatchState = "MatchState", -- ({ time, wave, nextWaveIn, public: PublicState[], private: { gold, income, lives }, nextWave: WaveDescription[] })
	CommandResult = "CommandResult", -- ({ seq, ok, reason?, data? })
	MatchResults = "MatchResults", -- (Results)
	Notify = "Notify", -- ({ key: string, params: {}? })  localised toast
})

-- UnreliableRemoteEvents, server -> client (high-frequency, loss-tolerant)
Remotes.S2C_UNRELIABLE = table.freeze({
	MonsterSnapshot = "MonsterSnapshot", -- (buffer) see Net/Snapshot.luau
})

-- Server-side rate limits (events per second, burst). Enforced by SecurityService.
Remotes.RATE = table.freeze({
	LobbyJoinBox = { rate = 2, burst = 4 },
	LobbyLeaveBox = { rate = 2, burst = 4 },
	LobbyStart = { rate = 1, burst = 2 },
	LobbyStartSolo = { rate = 1, burst = 2 },
	MatchCommand = { rate = 15, burst = 30 },
	MatchPostChoice = { rate = 1, burst = 3 },
	ClientReady = { rate = 1, burst = 2 },
})

return table.freeze(Remotes)
