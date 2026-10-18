export const getWebUrl = (): string => {
    return (process.env.WEB_URL || 'http://localhost:3000').trim().replace(/\/+$/, '');
};
