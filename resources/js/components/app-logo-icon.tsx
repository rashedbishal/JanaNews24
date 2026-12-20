import type { ImgHTMLAttributes } from 'react';

/** The newspaper's square mark, the same picture as the favicon. */
export default function AppLogoIcon(
    props: ImgHTMLAttributes<HTMLImageElement>,
) {
    return <img src="/brand/mark.png" alt="" {...props} />;
}
