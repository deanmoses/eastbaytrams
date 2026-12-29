<!--
@component
The way into street lookup from another page: a visitor picks a town and goes on to `/near`, which opens with it chosen.
It is a plain form, so it works with no script.
-->
<script lang="ts">
    import { resolve } from '$app/paths';

    interface Props {
        /** Each place the lookup covers, with the name `/near` knows it by in its address. */
        places: { name: string; place: string }[];
    }

    let { places }: Props = $props();
</script>

<form action={resolve('/near')}>
    <label for="town">Your town</label>
    <span class="pick">
        <select id="town" name="place" required>
            <option value="">Choose one</option>
            {#each places as { name, place } (place)}
                <option value={place}>{name}</option>
            {/each}
        </select>
    </span>
    <button type="submit">Find my street</button>
</form>

<style>
    form {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-xs) var(--space-s);
        align-items: center;
        max-width: var(--measure);
        margin: var(--space-s) auto var(--space-m);
    }

    label,
    button {
        font-family: var(--display);
        font-weight: 700;
        letter-spacing: var(--tracking-display);
    }

    label {
        flex-basis: 100%;
        font-size: var(--size-small);
    }

    .pick {
        position: relative;
        flex: 1 1 12rem;
    }

    .pick::after {
        content: '';
        position: absolute;
        top: 50%;
        right: var(--space-s);
        width: 0.7em;
        height: 0.45em;
        background: var(--green);
        translate: 0 -50%;
        clip-path: polygon(0 0, 100% 0, 50% 100%);
        pointer-events: none;
    }

    select,
    button {
        padding: var(--space-xs) var(--space-s);
        border: 1px solid var(--green);
        border-radius: 0;
    }

    select {
        width: 100%;
        background: var(--paper);
        appearance: none;
    }

    button {
        flex: 1 1 auto;
        background: var(--green);
        color: var(--paper);
        cursor: pointer;
    }
</style>
