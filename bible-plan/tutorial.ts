const dialog = document.querySelector<HTMLDialogElement>('#tutorial')!;
const player = dialog.querySelector<HTMLElement>('.tutorial-player')!;
const externalLink = dialog.querySelector<HTMLAnchorElement>('a')!;

if (typeof dialog.showModal === 'function') {
    for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-tutorial]')) {
        link.setAttribute('aria-haspopup', 'dialog');
        link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const source = new URL(link.href);
            const embed = new URL('https://www.youtube-nocookie.com/embed' + source.pathname);
            const start = source.searchParams.get('t');
            if (start) embed.searchParams.set('start', start);
            embed.searchParams.set('autoplay', '1');

            const frame = document.createElement('iframe');
            frame.title = 'Custom Bible Plan and Google Calendar tutorial';
            frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
            frame.allowFullscreen = true;
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            frame.src = embed.href;
            externalLink.href = link.href;
            dialog.showModal();
            event.preventDefault();
            player.replaceChildren(frame);
        });
    }

    dialog.querySelector('button')!.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => player.replaceChildren());
}
