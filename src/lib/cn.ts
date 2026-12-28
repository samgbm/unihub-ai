import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins class names; when two Tailwind utilities conflict, the last one wins. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
