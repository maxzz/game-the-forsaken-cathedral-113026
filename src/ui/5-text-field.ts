import { type Viewport } from "../game/viewport";

export interface TextFieldOptions {
    readonly value: string;
    readonly maxLength: number;
    readonly ariaLabel: string;
    readonly onEnter?: () => void;
}

//---------------------------------------------------------------------------

/**
 * A real `<input>` laid over the canvas. Canvas text entry cannot match the browser for
 * IME, selection, paste and screen readers, so names are typed into the DOM.
 */
export class TextField {
    readonly element = document.createElement('input');
    private rect = { x: 0, y: 0, width: 0, height: 0 };
    private readonly unsubscribe: () => void;

    constructor(
        private readonly host: HTMLElement,
        private readonly viewport: Viewport,
        options: TextFieldOptions,
    ) {
        const input = this.element;
        input.className = 'name-field';
        input.value = options.value;
        input.maxLength = options.maxLength;
        input.spellcheck = false;
        input.autocomplete = 'off';
        input.setAttribute('aria-label', options.ariaLabel);
        input.addEventListener('keydown', (event) => {
            event.stopPropagation();
            if (event.key === 'Enter') {
                event.preventDefault();
                options.onEnter?.();
            }
        });
        host.appendChild(input);
        this.unsubscribe = viewport.onChange(() => this.layout());
    }

    get value(): string {
        return this.element.value;
    }

    place(x: number, y: number, width: number, height: number): void {
        this.rect = { x, y, width, height };
        this.layout();
    }

    focus(): void {
        this.element.focus();
        this.element.select();
    }

    destroy(): void {
        this.unsubscribe();
        this.element.remove();
    }

    private layout(): void {
        const { x, y, width, height } = this.rect;
        const corner = this.viewport.toClient(x, y);
        const scale = this.viewport.scale;
        const style = this.element.style;
        style.left = `${corner.x}px`;
        style.top = `${corner.y}px`;
        style.width = `${width * scale}px`;
        style.height = `${height * scale}px`;
        style.fontSize = `${height * 0.48 * scale}px`;
        style.padding = `0 ${height * 0.32 * scale}px`;
        style.display = this.host.isConnected ? 'block' : 'none';
    }
}
