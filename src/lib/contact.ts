export const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || 'hello@aki.sh';
export const contactLimits = { name: 100, email: 254, subject: 200, message: 5000 } as const;
