/** Someone or something people can mention in a text field: "@" with a username, or "#" with the name of a channel. */
export type Mention = { sign: "@" | "#"; name: string; /** The display name of a member. */ shown?: string };
