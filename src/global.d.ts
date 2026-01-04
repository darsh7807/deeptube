
// Mock external modules so TS doesn't complain about missing node_modules
declare module 'react' {
    export = React;
    export as namespace React;
    namespace React {
        type FC<P = {}> = Function;
        type ReactNode = any;
        function useState<T>(initial: T): [T, (k: T) => void];
        function useEffect(cb: () => void, deps?: any[]): void;
        function createElement(type: any, props?: any, ...children: any[]): any;
        const StrictMode: any;
    }
}

declare module 'react-dom/client' {
    export function createRoot(container: any): { render: (node: any) => void };
}

declare module 'lucide-react' {
    export const Youtube: any;
    export const Loader2: any;
    export const Download: any;
    export const Microscope: any;
    export const Zap: any;
    export const RefreshCw: any;
    export const AlertCircle: any;
    export const FileText: any;
    export const Key: any;
}

// Mock Chrome API
declare namespace chrome {
    export namespace tabs {
        function query(queryInfo: any, callback: (result: any[]) => void): void;
    }
}

// Minimal JSX definition to satisfy the compiler
declare namespace JSX {
    interface IntrinsicElements {
        [elemName: string]: any;
    }
    interface ElementClass {
        render: any;
    }
    interface ElementAttributesProperty { props: {}; }
    interface ElementChildrenAttribute { children: {}; }
}
