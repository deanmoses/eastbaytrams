<!--
@component
The field a visitor types a street into, with the streets it could mean in a list under it. The page works out the
list, with `suggestions()` of address.ts, since it words an answer where there is none. The arrow keys move through the
list, Enter takes the street they are on, and Escape closes it.
-->
<script lang="ts">
    interface Props {
        /** The field's id, for its label. */
        id: string;
        /** What is typed. */
        value: string;
        /** The streets it could mean. */
        suggested: string[];
        /** The street it names outright, where it does. */
        chosen: string | undefined;
        placeholder: string;
        disabled: boolean;
        /** Called when the visitor types or picks a street. */
        onchange: () => void;
    }

    let { id, value = $bindable(), suggested, chosen, placeholder, disabled, onchange }: Props = $props();

    /** Whether the field has the keyboard. */
    let listening = $state(false);
    /** Which street of the list the arrow keys are on. */
    let active = $state(0);
    /** The list shows while the field has the keyboard and what is typed is not yet one street and no other. */
    const open = $derived(listening && suggested.length > 0 && !(suggested.length === 1 && suggested[0] === chosen));

    function typed(): void {
        active = 0;
        onchange();
    }

    function pick(name: string): void {
        value = name;
        typed();
    }

    function keyed(event: KeyboardEvent): void {
        if (!open) return;
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp': {
                event.preventDefault();
                const step = event.key === 'ArrowDown' ? 1 : suggested.length - 1;
                active = (active + step) % suggested.length;
                break;
            }
            case 'Enter': {
                event.preventDefault();
                const name = suggested[active];
                if (name !== undefined) pick(name);
                break;
            }
            case 'Escape': {
                listening = false;
                break;
            }
            default:
        }
    }
</script>

<div>
    <input
        {id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls="{id}-list"
        aria-activedescendant={open && suggested[active] !== undefined ? `${id}-${String(active)}` : undefined}
        autocomplete="off"
        data-1p-ignore
        data-lpignore="true"
        data-bwignore
        data-form-type="other"
        autocapitalize="words"
        spellcheck="false"
        {placeholder}
        {disabled}
        bind:value
        oninput={typed}
        onfocus={() => (listening = true)}
        onblur={() => (listening = false)}
        onkeydown={keyed}
    />
    {#if open}
        <ul id="{id}-list" role="listbox" aria-label="Streets">
            {#each suggested as name, index (name)}
                <!-- The keyboard reaches an option through the field: the arrow keys and Enter, in `keyed`. -->
                <li
                    id="{id}-{index}"
                    role="option"
                    aria-selected={index === active}
                    class={{ active: index === active }}
                    onpointerdown={(event) => {
                        // Keeps the field from losing its place before the street is taken.
                        event.preventDefault();
                        pick(name);
                    }}
                >
                    {name}
                </li>
            {/each}
        </ul>
    {/if}
</div>

<style>
    div {
        position: relative;
        display: grid;
    }

    ul {
        position: absolute;
        z-index: 1;
        top: 100%;
        right: 0;
        left: 0;
        margin: 0;
        padding: 0;
        border: 1px solid var(--green);
        border-top: 0;
        background: var(--paper);
        list-style: none;
    }

    li {
        padding: var(--space-xs);
        cursor: pointer;
    }

    li.active {
        background: var(--green);
        color: var(--paper);
    }
</style>
