// Browser entry of the harness: a minimal BB chat column that loads the real plugin
// entry points (app.tsx front, server.ts RPC) against the fake host runtime.
import { host, panes } from "./install";
import { PaneThread } from "./host";
import { createRoot } from "react-dom/client";
import app from "../../app";
import activate, { contract } from "../../server";

type Banner = { id: string; chrome: string; component: () => React.ReactNode };
type Customization = { id: string; scopes: string[]; banners: Banner[] };

const customizations: Customization[] = [];
const definition = app as unknown as { __bbPluginApp: boolean; setup(api: unknown): void };
definition.setup({ composer: { customize: (c: Customization) => customizations.push(c) } });
activate(host.serverApi as never);

const banners = customizations.flatMap(c => c.banners);
function Chat() {
  return (
    <>
      {banners.map(({ id, component: Component }) => (
        <div key={id} data-bb-plugin="touch-grass" data-banner={id}><Component /></div>
      ))}
    </>
  );
}
/** Split view: several chats of one page, each with its own meadow. */
function Panes({ threads }: { threads: string[] }) {
  return (
    <div style={{ display: "flex", gap: 20 }}>
      {threads.map(id => (
        <div key={id} data-pane={id} style={{ flex: 1 }}>
          <PaneThread.Provider value={id}><Chat /></PaneThread.Provider>
        </div>
      ))}
    </div>
  );
}
createRoot(document.getElementById("banner")!).render(panes ? <Panes threads={panes} /> : <Chat />);

Object.assign(window, {
  bb: { ...host, registered: { customizations: JSON.parse(JSON.stringify(customizations)), rpc: Object.keys(contract) } },
});
