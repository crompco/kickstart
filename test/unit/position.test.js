import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { attach, attachmentClasses, parseAttachment, parseConstraints } from '../../src/helpers/position';
import { flushPromises, setRect, setViewport } from '../helpers/layout';

let target;
let element;

beforeEach(() => {
    setViewport(1000, 800);
    target = document.createElement('button');
    element = document.createElement('div');
    document.body.append(target, element);
    setRect(target, { x: 100, y: 100, width: 50, height: 20 });
    setRect(element, { width: 80, height: 30 });
});

afterEach(() => {
    document.body.innerHTML = '';
});

describe('parseAttachment', () => {
    test('reads vertical and horizontal words', () => {
        expect(parseAttachment('top left')).toEqual({ vertical: 'top', horizontal: 'left' });
        expect(parseAttachment('bottom right')).toEqual({ vertical: 'bottom', horizontal: 'right' });
        expect(parseAttachment('center left')).toEqual({ vertical: 'middle', horizontal: 'left' });
        expect(parseAttachment('middle center')).toEqual({ vertical: 'middle', horizontal: 'center' });
    });

    test('fills a missing word and ignores unknown words', () => {
        expect(parseAttachment('bottom 20')).toEqual({ vertical: 'bottom', horizontal: 'center' });
        expect(parseAttachment('left')).toEqual({ vertical: 'middle', horizontal: 'left' });
        expect(parseAttachment('', 'bottom center')).toEqual({ vertical: 'bottom', horizontal: 'center' });
        expect(parseAttachment('nonsense', 'top right')).toEqual({ vertical: 'top', horizontal: 'right' });
    });
});

test('parseConstraints reads tether constraints', () => {
    expect(parseConstraints([{ to: 'window', attachment: 'together ks-together' }]))
        .toMatchObject({ vertical: true, horizontal: false, alignHorizontal: true, pin: false, boundary: [] });
    expect(parseConstraints([{ to: 'scrollParent', attachment: 'none ks-together' }]))
        .toMatchObject({ vertical: false, alignHorizontal: true, boundary: 'clippingAncestors' });
    expect(parseConstraints([{ to: 'window', attachment: 'together', pin: true }]))
        .toMatchObject({ vertical: true, horizontal: true, pin: true });
    expect(parseConstraints(null)).toMatchObject({ vertical: false, horizontal: false, pin: false });
});

test('attachmentClasses names the element and target attachment', () => {
    expect(attachmentClasses({
        attachment: { vertical: 'top', horizontal: 'left' },
        targetAttachment: { vertical: 'bottom', horizontal: 'right' },
    })).toEqual([
        'ks-element-attached-top',
        'ks-element-attached-left',
        'ks-target-attached-bottom',
        'ks-target-attached-right',
    ]);
    expect(attachmentClasses(null)).toEqual([]);
});

describe('attach', () => {
    let attached;

    function attachReporting(options) {
        attached = null;

        return attach(target, element, {
            ...options,
            onUpdate: (data) => {
                attached = data;
            },
        });
    }

    test('places the element on the target attachment and reports it', async () => {
        const positioner = attachReporting({ attachment: 'top center', targetAttachment: 'bottom center' });
        await flushPromises();

        expect(element.style.position).toBe('absolute');
        expect(element.style.left).toBe('85px');
        expect(element.style.top).toBe('120px');
        expect(attached).toEqual({
            attachment: { vertical: 'top', horizontal: 'center' },
            targetAttachment: { vertical: 'bottom', horizontal: 'center' },
        });

        positioner.destroy();
    });

    test('adds no classes to the element', async () => {
        element.className = 'owner-class';
        const positioner = attachReporting({});
        await flushPromises();

        expect(element.className).toBe('owner-class');
        positioner.destroy();
    });

    test('uses the strategy before the first position is computed', () => {
        // The first measurement must see the element with its final position
        const positioner = attach(target, element, { strategy: 'fixed' });

        expect(element.style.position).toBe('fixed');

        positioner.destroy();
    });

    test('aligns the right edges', async () => {
        const positioner = attach(target, element, { attachment: 'top right', targetAttachment: 'bottom right' });
        await flushPromises();

        expect(element.style.left).toBe('70px');
        positioner.destroy();
    });

    test('flips above the target when there is no room below', async () => {
        setViewport(1000, 140);
        const positioner = attachReporting({
            constraints: [{ to: 'window', attachment: 'together' }],
        });
        await flushPromises();

        expect(element.style.top).toBe('70px');
        expect(attached.targetAttachment.vertical).toBe('top');
        expect(attached.attachment.vertical).toBe('bottom');
        positioner.destroy();
    });

    test('does not flip without a constraint', async () => {
        setViewport(1000, 140);
        const positioner = attach(target, element, {});
        await flushPromises();

        expect(element.style.top).toBe('120px');
        positioner.destroy();
    });

    test('ks-together moves a centered element to the right edge', async () => {
        setViewport(200, 800);
        setRect(target, { x: 150, y: 100, width: 40, height: 20 });
        setRect(element, { width: 100, height: 30 });

        const positioner = attachReporting({
            constraints: [{ to: 'window', attachment: 'none ks-together' }],
        });
        await flushPromises();

        expect(element.style.left).toBe('90px');
        expect(attached.attachment.horizontal).toBe('right');
        positioner.destroy();
    });

    test('pin shifts the element back into the viewport', async () => {
        setRect(target, { x: 0, y: 100, width: 20, height: 20 });

        const positioner = attach(target, element, {
            constraints: [{ to: 'window', attachment: 'none', pin: true }],
        });
        await flushPromises();

        expect(element.style.left).toBe('0px');
        positioner.destroy();
    });

    test('matchWidth gives the element the target width', async () => {
        const positioner = attach(target, element, { matchWidth: true });
        await flushPromises();

        expect(element.style.width).toBe('50px');
        positioner.destroy();
    });

    test('destroy stops updates', async () => {
        const positioner = attach(target, element, {});
        await flushPromises();
        positioner.destroy();

        element.style.top = '';
        window.dispatchEvent(new Event('resize'));
        await flushPromises();
        expect(element.style.top).toBe('');
    });
});
