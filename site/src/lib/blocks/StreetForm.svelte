<!--
@component
The way into street lookup from another page: a visitor picks a town and goes on to `/near`, which opens with it chosen.
It is a plain form, so it works with no script.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import Dropdown from './Dropdown.svelte';

    interface Props {
        /** Each place the lookup covers, with the name `/near` knows it by in its address. */
        places: { name: string; place: string }[];
    }

    let { places }: Props = $props();
</script>

<form action={resolve('/near')}>
    <label for="town">Your town</label>
    <span class="town">
        <Dropdown id="town" name="place" required>
            <option value="">Choose one</option>
            {#each places as { name, place } (place)}
                <option value={place}>{name}</option>
            {/each}
        </Dropdown>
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

    .town {
        flex: 1 1 12rem;
    }

    button {
        flex: 1 1 auto;
        padding: var(--space-xs) var(--space-s);
        border: 1px solid var(--green);
        border-radius: 0;
        background: var(--green);
        color: var(--paper);
        cursor: pointer;
    }
</style>
