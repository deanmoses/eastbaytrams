<!--
@component
A specimen of what src/style.css gives every page: the type sizes, the spaces, and each plain element a long page
of text will use. A development page: the build leaves it out. The words are filler.
-->
<script lang="ts">
    const sizes = ['small', 'body', 'lead', 'heading', 'roll', 'kicker', 'motto', 'title', 'title-plate'];
    const spaces = ['2xs', 'xs', 's', 'm', 'l', 'xl', '2xl', 'section'];
</script>

<svelte:head>
    <title>Type and space · development</title>
</svelte:head>

<main>
    <h1>Type and space</h1>
    <p>
        A development page. It shows what <code>src/style.css</code> gives every page, so a change to that file can be looked
        at here.
    </p>

    <section>
        <h2>Type sizes</h2>
        {#each sizes as size (size)}
            <p class="size {size}">{size}</p>
        {/each}
    </section>

    <section>
        <h2>Spaces</h2>
        {#each spaces as space (space)}
            <p class="space"><span class="bar {`space-${space}`}"></span> {space}</p>
        {/each}
    </section>

    <section>
        <h2>Long text</h2>
        <p>
            A paragraph of body text, with <a href="#top">a link</a>, <b>bold</b>, <i>italic</i> and
            <small>small print</small>. It runs long enough to wrap onto a second line at any width, which is what shows
            the line height.
        </p>
        <h3>A third-level heading</h3>
        <p>The paragraph under it.</p>
        <ul>
            <li>A plain list item.</li>
            <li>A second, long enough to wrap onto another line on a phone, so its indent can be seen.</li>
        </ul>
        <ol>
            <li>A numbered item.</li>
            <li>Another.</li>
        </ol>
        <blockquote>
            <p>A quotation, set off from the text around it by a rule down its side.</p>
        </blockquote>
        <figure>
            <div class="picture"></div>
            <figcaption>A caption under a picture.</figcaption>
        </figure>
        <table>
            <thead>
                <tr><th scope="col">Column</th><th scope="col">Another</th><th scope="col">Number</th></tr>
            </thead>
            <tbody>
                <tr><td>A cell</td><td>Its neighbor</td><td>1,234</td></tr>
                <tr><td>A second row</td><td>Its neighbor</td><td>56</td></tr>
            </tbody>
        </table>
        <hr />
        <p>The text after a rule.</p>
    </section>

    <div class="wide">
        A direct child of <code>main</code> that sets <code>max-width: var(--measure-wide)</code>, as a map would.
    </div>
</main>

<style>
    .size {
        margin-block: 0 var(--space-s);
        line-height: var(--leading-heading);
    }

    /* One class for each step of the scale, so that each line is set at the size it names. */
    .small {
        font-size: var(--size-small);
    }

    .body {
        font-size: var(--size-body);
    }

    .lead {
        font-size: var(--size-lead);
    }

    .heading {
        font-size: var(--size-heading);
    }

    .roll {
        font-size: var(--size-roll);
    }

    .kicker {
        font-size: var(--size-kicker);
    }

    .motto {
        font-size: var(--size-motto);
    }

    .title {
        font-size: var(--size-title);
    }

    .title-plate {
        font-size: var(--size-title-plate);
    }

    .lead,
    .heading,
    .roll,
    .kicker,
    .motto,
    .title,
    .title-plate {
        font-family: var(--display);
        font-weight: 700;
        color: var(--green);
    }

    .space {
        display: flex;
        align-items: center;
        gap: var(--space-s);
        margin-block: 0 var(--space-xs);
    }

    .bar {
        height: var(--space-m);
        background: var(--brick);
    }

    .space-2xs {
        width: var(--space-2xs);
    }

    .space-xs {
        width: var(--space-xs);
    }

    .space-s {
        width: var(--space-s);
    }

    .space-m {
        width: var(--space-m);
    }

    .space-l {
        width: var(--space-l);
    }

    .space-xl {
        width: var(--space-xl);
    }

    .space-2xl {
        width: var(--space-2xl);
    }

    .space-section {
        width: var(--space-section);
    }

    .picture {
        aspect-ratio: 3 / 2;
        background: var(--gold);
    }

    .wide {
        max-width: var(--measure-wide);
        margin-top: var(--space-section);
        padding: var(--space-m);
        background: var(--gold);
    }
</style>
