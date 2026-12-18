namespace aiSearch {
    interface BingContext {
        id: number;
        name: string;
        url: string;
        snippet: string;
        engine: string;
    }


    interface BingImageContext {
        id: number;
        name: string;
        url: string;
        source?: string;
        img: string;
        thumbnail?: string;
        snippet?: string;
        engine: string;
    }
}