import { render } from "preact";
import "bootstrap/dist/css/bootstrap.min.css";

export function App() {
    return <>hello</>;
}

render(<App />, document.getElementById("app")!);
