<!--
Pages under dev/ are for development only: they show work the owner has not approved for the live site. The build
leaves them out of build/, as vite.config.js explains. Never link to one from a page a visitor sees.
-->
<script>
	let { children } = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex">
</svelte:head>

{@render children()}
