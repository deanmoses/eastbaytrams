/** Whether this build shows the whole site: vite.config.ts writes it in, from the launch switch in launch.ts. */
interface ImportMetaEnv {
    readonly launched: boolean;
}
