import { button, defineMail, mailLayout, subcopy } from 'mimarjs/mail'
import { html } from 'mimarjs/view'

export interface TeamInvitationData {
    /** The team's name. */
    team: string
    /** The signed link that accepts the invitation. */
    url: string
}

/** The invitation to join a team, with the link that accepts it. */
export const TeamInvitationMail = defineMail({
    name: 'TeamInvitationMail',
    subject: (data: TeamInvitationData) => `Join ${data.team}`,
    view: (data: TeamInvitationData) =>
        mailLayout(
            html`<h1>You are invited to join ${data.team}</h1>
<p>Accept the invitation to work in the team.</p>
${button(data.url, 'Accept the invitation')}
<p>No account yet? Create one with this email address and verify it, then open this link again. It works for seven days.</p>
<p>If you did not expect this invitation, you can ignore this email.</p>
${subcopy(html`If the button does not work, copy this address into your browser: <a href="${data.url}">${data.url}</a>`)}`,
            { preheader: `Join ${data.team}` },
        ),
})
