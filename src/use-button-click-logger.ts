import { useEffect, useRef } from "react";

export type ButtonClickLogEntry<TGameState = unknown> = {
  id: string;
  createdAt: string;
  storageKey: string;
  buttonPressCount: number;
  event: ButtonClickEventSnapshot;
  button: ButtonSnapshot;
  gameState: SerializableSnapshot<TGameState>;
};

export type ButtonClickEventSnapshot = {
  type: string;
  timeStamp: number;
  isTrusted: boolean;
  bubbles: boolean;
  cancelable: boolean;
  defaultPrevented: boolean;
  eventPhase: number;
  detail: number;
  button: number;
  buttons: number;
  clientX: number;
  clientY: number;
  screenX: number;
  screenY: number;
  pageX: number;
  pageY: number;
  offsetX: number;
  offsetY: number;
  movementX: number;
  movementY: number;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  pointerType?: string;
  pointerId?: number;
  path: ElementSnapshot[];
  target: ElementSnapshot | null;
};

export type ButtonSnapshot = ElementSnapshot & {
  disabled: boolean;
  formAction: string | null;
  formId: string | null;
  formMethod: string | null;
  formName: string | null;
  name: string;
  type: string;
  value: string;
};

export type ElementSnapshot = {
  tagName: string;
  id: string;
  className: string;
  textContent: string;
  role: string | null;
  ariaLabel: string | null;
  title: string;
  attributes: Record<string, string>;
  dataset: Record<string, string>;
};

export type SerializableSnapshot<TValue> =
  | { ok: true; value: TValue }
  | { ok: false; value: string; error: string };

export type UseButtonClickLoggerOptions<TGameState = unknown> = {
  enabled?: boolean;
  storageKey?: string;
  maxEntries?: number;
  getGameState: () => TGameState;
};

const DEFAULT_STORAGE_KEY = "tennis-helper:button-click-events";

export function useButtonClickLogger<TGameState>({
  enabled = true,
  storageKey = DEFAULT_STORAGE_KEY,
  maxEntries,
  getGameState
}: UseButtonClickLoggerOptions<TGameState>) {
  const getGameStateRef = useRef(getGameState);

  useEffect(() => {
    getGameStateRef.current = getGameState;
  }, [getGameState]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    const handleClick = (event: MouseEvent) => {
      const button = getClickedButton(event);

      if (!button) {
        return;
      }

      const previousEntries = readLocalStorageEntries(storageKey);
      const buttonPressCount =
        readButtonPressCount(storageKey, previousEntries.length) + 1;
      const entry: ButtonClickLogEntry<TGameState> = {
        id: createLogId(),
        createdAt: new Date().toISOString(),
        storageKey,
        buttonPressCount,
        event: snapshotEvent(event),
        button: snapshotButton(button),
        gameState: toSerializableSnapshot(getGameStateRef.current())
      };

      appendLocalStorageEntry(
        storageKey,
        entry,
        previousEntries,
        buttonPressCount,
        maxEntries
      );
    };

    window.document.addEventListener("click", handleClick, { capture: true });

    return () => {
      window.document.removeEventListener("click", handleClick, {
        capture: true
      });
    };
  }, [enabled, maxEntries, storageKey]);
}

function getClickedButton(event: MouseEvent) {
  if (!(event.target instanceof Element)) {
    return null;
  }

  return event.target.closest("button");
}

function snapshotEvent(event: MouseEvent): ButtonClickEventSnapshot {
  const pointerEvent = event as PointerEvent;

  return {
    type: event.type,
    timeStamp: event.timeStamp,
    isTrusted: event.isTrusted,
    bubbles: event.bubbles,
    cancelable: event.cancelable,
    defaultPrevented: event.defaultPrevented,
    eventPhase: event.eventPhase,
    detail: event.detail,
    button: event.button,
    buttons: event.buttons,
    clientX: event.clientX,
    clientY: event.clientY,
    screenX: event.screenX,
    screenY: event.screenY,
    pageX: event.pageX,
    pageY: event.pageY,
    offsetX: event.offsetX,
    offsetY: event.offsetY,
    movementX: event.movementX,
    movementY: event.movementY,
    altKey: event.altKey,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    shiftKey: event.shiftKey,
    pointerType: pointerEvent.pointerType,
    pointerId: pointerEvent.pointerId,
    path: getEventPath(event).map(snapshotElement),
    target:
      event.target instanceof Element ? snapshotElement(event.target) : null
  };
}

function snapshotButton(button: HTMLButtonElement): ButtonSnapshot {
  return {
    ...snapshotElement(button),
    disabled: button.disabled,
    formAction: button.form?.action ?? null,
    formId: button.form?.id ?? null,
    formMethod: button.form?.method ?? null,
    formName: button.form?.name ?? null,
    name: button.name,
    type: button.type,
    value: button.value
  };
}

function snapshotElement(element: Element): ElementSnapshot {
  const htmlElement = element as HTMLElement;

  return {
    tagName: element.tagName,
    id: element.id,
    className: element.className,
    textContent: normalizeText(element.textContent),
    role: element.getAttribute("role"),
    ariaLabel: element.getAttribute("aria-label"),
    title: htmlElement.title ?? "",
    attributes: snapshotAttributes(element),
    dataset: snapshotDataset(htmlElement)
  };
}

function snapshotAttributes(element: Element) {
  return Array.from(element.attributes).reduce<Record<string, string>>(
    (attributes, attribute) => {
      attributes[attribute.name] = attribute.value;
      return attributes;
    },
    {}
  );
}

function snapshotDataset(element: HTMLElement) {
  return Object.entries(element.dataset).reduce<Record<string, string>>(
    (dataset, [key, value]) => {
      if (value !== undefined) {
        dataset[key] = value;
      }

      return dataset;
    },
    {}
  );
}

function getEventPath(event: MouseEvent) {
  if (typeof event.composedPath === "function") {
    return event.composedPath().filter((item): item is Element => {
      return item instanceof Element;
    });
  }

  if (!(event.target instanceof Element)) {
    return [];
  }

  const path: Element[] = [];
  let element: Element | null = event.target;

  while (element) {
    path.push(element);
    element = element.parentElement;
  }

  return path;
}

function appendLocalStorageEntry<TGameState>(
  storageKey: string,
  entry: ButtonClickLogEntry<TGameState>,
  previousEntries: unknown[],
  buttonPressCount: number,
  maxEntries?: number
) {
  try {
    const allEntries = [...previousEntries, entry];
    const nextEntries =
      maxEntries && maxEntries > 0 ? allEntries.slice(-maxEntries) : allEntries;

    window.localStorage.setItem(storageKey, JSON.stringify(nextEntries));
    window.localStorage.setItem(
      getButtonPressCountStorageKey(storageKey),
      String(buttonPressCount)
    );
  } catch {
    // Logging should never break gameplay.
  }
}

function readLocalStorageEntries(storageKey: string) {
  const rawValue = window.localStorage.getItem(storageKey);

  if (!rawValue) {
    return [];
  }

  try {
    const parsedValue = JSON.parse(rawValue);
    return Array.isArray(parsedValue) ? parsedValue : [];
  } catch {
    return [];
  }
}

function readButtonPressCount(storageKey: string, fallbackCount: number) {
  const rawValue = window.localStorage.getItem(
    getButtonPressCountStorageKey(storageKey)
  );
  const parsedValue = rawValue ? Number.parseInt(rawValue, 10) : NaN;

  return Number.isFinite(parsedValue) ? parsedValue : fallbackCount;
}

function getButtonPressCountStorageKey(storageKey: string) {
  return `${storageKey}:button-press-count`;
}

function toSerializableSnapshot<TValue>(
  value: TValue
): SerializableSnapshot<TValue> {
  try {
    return { ok: true, value: JSON.parse(JSON.stringify(value)) as TValue };
  } catch (error) {
    return {
      ok: false,
      value: String(value),
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

function normalizeText(text: string | null) {
  return text?.replace(/\s+/g, " ").trim() ?? "";
}

function createLogId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
