import "@testing-library/jest-dom";

// jsdom has no modal dialogs yet. This covers the parts the drawers rely on.
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}
if (typeof AbortSignal !== "undefined") {
  AbortSignal.timeout ??= () => new AbortController().signal;
}
