Gendeck turns whole ComfyUI workflows into single cards on a canvas. ComfyUI is powerful, but a finished workflow is often a dense graph of loaders, samplers and switches that only its author can read. In Gendeck you import that graph once, choose which of its settings matter, and from then on it is one node with a prompt, a few controls and a result.

Those nodes can then be wired into something larger. A text card feeds an image workflow, its result goes into an edit, and the edit becomes the first frame of a video. Each step may hide dozens of nodes, but the canvas only shows the idea: what goes in, what comes out, and what happens next. Every run stays on the card that made it, so earlier versions can be browsed, compared side by side and exported.

It runs on your own machine. A small Fastify server talks to ComfyUI, and a React canvas runs in the browser or as a desktop app. Workflows and canvases are plain JSON files in folders you choose. For a team, the same server can run on one GPU machine in the local network, where everyone opens it in a browser with their own canvases and workflow library, and the queue shows whose job is running.

Gendeck is an internal tool for Monomango.
