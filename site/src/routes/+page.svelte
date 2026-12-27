<script>
	// Tells search engines the site's name and whose it is. It names no person.
	const structuredData = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebSite',
				'@id': 'https://eastbaytrams.org/#website',
				url: 'https://eastbaytrams.org/',
				name: 'East Bay Trams',
				alternateName: 'San Francisco East Bay Trams',
				inLanguage: 'en-US',
				publisher: { '@id': 'https://eastbaytrams.org/#organization' }
			},
			{
				'@type': 'Organization',
				'@id': 'https://eastbaytrams.org/#organization',
				name: 'East Bay Trams',
				alternateName: 'San Francisco East Bay Trams',
				url: 'https://eastbaytrams.org/',
				logo: 'https://eastbaytrams.org/built/icon-192.png',
				description: "A public campaign to bring trams back to San Francisco's East Bay."
			}
		]
	};
	// A "<" inside the data must not be able to end the script element.
	const structuredDataTag =
		'<script type="application/ld+json">' + JSON.stringify(structuredData).replace(/</g, '\\u003c') + '</' + 'script>';
</script>

<svelte:head>
	<title>East Bay Trams: bring trams back to the East Bay</title>
	<meta name="description" content="Trams built the East Bay. A campaign to bring them back to eleven towns, from Richmond to Hayward.">
	<link rel="canonical" href="https://eastbaytrams.org/">

	<!-- What a shared link shows. These addresses must be whole, with the domain. -->
	<meta property="og:type" content="website">
	<meta property="og:site_name" content="East Bay Trams">
	<meta property="og:url" content="https://eastbaytrams.org/">
	<meta property="og:title" content="East Bay Trams">
	<meta property="og:description" content="Trams built this place. Bring them back to eleven towns, from Richmond to Hayward.">
	<meta property="og:image" content="https://eastbaytrams.org/built/og.png">
	<meta property="og:image:width" content="1200">
	<meta property="og:image:height" content="630">
	<meta property="og:image:alt" content="East Bay Trams, in green poster lettering, above a small teal and cream tram on grassy track.">
	<meta name="twitter:card" content="summary_large_image">

	{@html structuredDataTag}
</svelte:head>

<header class="hero">
  <img class="landscape" src="hero/tram-on-street.webp" width="1536" height="1024"
       alt="A small green and cream tram signed Fourth Street on a street of shops, with people walking, a cyclist in a bike lane and golden hills behind.">
  <div class="title">
    <p class="kicker">San Francisco</p>
    <h1>East Bay Trams</h1>
    <div class="squares" aria-hidden="true"></div>
    <p class="motto">Trams built this place. Bring them back.</p>
  </div>
</header>

<main>

<section>
  <!-- The no-break spaces leave one place to break, so a phone shows two lines: "The East Bay", "is tram territory". -->
  <h2>The East&nbsp;Bay is&nbsp;tram&nbsp;territory</h2>
  <p>Trams ran here from 1869 to 1948. The first was a horse-drawn car on Telegraph and Broadway in Oakland. At their peak in the 1920s, East Bay streetcars carried more than 100 million passengers a year.</p>
  <p>Then the tracks came up. <b>It&rsquo;s time to lay them again.</b></p>
  <p class="towns">Richmond, San&nbsp;Pablo, El&nbsp;Cerrito, Albany, Berkeley, Emeryville, Oakland, Piedmont, Alameda, San&nbsp;Leandro, Hayward.</p>
</section>

<section>
  <h2>A new kind of tram</h2>
  <p>One small car that fits the streets we already have.</p>
  <ul class="points">
    <li><b>Small &amp; light.</b> Cheaper: shallow tracks leave most utilities where they are.</li>
    <li><b>Battery-powered.</b> No overhead wires or poles.</li>
    <li><b>On time.</b> In its own lane, so traffic can&rsquo;t hold it up.</li>
    <li><b>Frequent.</b> Driverless, so small trams can come often.</li>
  </ul>
</section>

<section>
  <h2>More is coming</h2>
  <p>Stay tuned. This campaign is just beginning.</p>
</section>

</main>

<footer>
  <div class="squares" aria-hidden="true"></div>
  <p>East Bay Trams is a public campaign to bring trams back to San Francisco&rsquo;s East Bay.</p>
  <p>The drawings, colors and writing on this site are in the public domain. Use them for anything.</p>
</footer>
