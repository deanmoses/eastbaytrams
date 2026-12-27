// The map data that pages read from maps/network/ through the #maps alias, which vite.config.js sets. The type
// checker does not follow that alias, and the files' shapes are documented in maps/network/CLAUDE.md, not typed.
declare module '#maps/*.json' {
	const value: any;
	export default value;
}
