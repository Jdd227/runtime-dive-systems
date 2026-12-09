---
title: FishWatch Update: Apparently, Teaching AI to Identify Fish Is Hard
date: 2026-12-09
project: FishWatch
excerpt: Training a custom AI model to identify Puget Sound marine life, with a few interesting setbacks along the way.
draft: false
---
FishWatch is now up to over 2,500 recordings and roughly 13 GB of underwater footage from Redondo.

I've spent the last few days working on the AI side of things, specifically trying to train my own model to identify marine life here in Puget Sound.

The existing AI models are interesting, but they're not particularly good at identifying fish in our typical PNW diving conditions. So naturally, I decided to try building my own.

This has turned into a much bigger project than I originally anticipated, but I've been learning quite a bit along the way.

## Training the AI

I've built software that allows me to review recordings, identify marine life, draw bounding boxes around individual fish, and generate training data for the AI.

For those unfamiliar with how this works, I'm essentially showing the AI an image, telling it what it's looking at and where in the image that particular subject is located. Do this enough times, and hopefully the AI starts recognizing things on its own.

The challenge is that a perfectly clear image of a lingcod looks considerably different from a lingcod 15 feet away in typical Puget Sound visibility. Add suspended particulate, poor lighting, and fish swimming in and out of frame, and things get a little more complicated.

I've also been working on automating this process because manually identifying thousands of fish is not how I want to spend my evenings.

The first custom model was trained using 251 images. Unfortunately, 228 of those were scuba divers. Apparently, I've built a better diver detector than a fish detector.

I've since experimented with pulling additional reference images from NOAA, expanding the species database, and developing an automated training system.

The results so far? Not great.

One of my latest models managed two correct detections and 683 false positives at one of the thresholds I tested. Needless to say, that model isn't going live.

## Automating the Training Process

What I'd really like to accomplish is having the AI working on improving itself while I'm off doing other things.

FishWatch is already collecting new footage throughout the day. My goal is to have the software review that footage, identify potential training material, generate annotations, and build new datasets with minimal involvement from me.

I can then review questionable identifications, make corrections, and use that information to train another version of the model.

Of course, there's a problem with letting an AI that doesn't know what a fish looks like teach itself what a fish looks like. I need to make sure it's not just getting progressively better at being wrong.

I've been experimenting with different confidence thresholds, training datasets, and ways of evaluating the models before allowing them to replace the existing one.

Everything is currently being processed locally on my MacBook Pro. Between recording the livestream, running AI identification, hosting the public archive, and experimenting with new models, I've been keeping the computer fairly busy.

One of my objectives with this project is to accomplish as much as possible without paying for monthly AI or cloud computing subscriptions.

## What Happens When I'm Not Diving?

One of the things I've enjoyed most about FishWatch is seeing what happens at Redondo when we're not in the water.

As divers, we get a relatively small sample of what's happening at a dive site. Even if you're diving the same site several times a week, you're missing the vast majority of the activity.

FishWatch has already captured harbor seals, schools of fish, and quite a few divers, including myself.

I'm particularly interested in seeing what the data looks like after six months or a year of continuous recording.

Are certain species more active at particular times of day? Does harbor seal activity correlate with tidal changes? How much does marine life activity change throughout the year?

I'd eventually like to integrate tide and current data directly into FishWatch and start looking for some of those patterns.

Having thousands of recordings is interesting, but being able to extract useful information from those recordings is where I think this project could get really interesting.

## Keeping Everything Online

Aside from the AI development, I've also been working on making FishWatch more reliable.

YouTube streams disconnect, video decoders occasionally stop working, storage fills up, and sometimes things just stop working for no obvious reason.

I've built a desktop control application, automatic storage management, reconnection routines, and a few other tools to help keep everything running.

The recording archive is currently configured with a 20 GB storage limit and a 30-day retention period, with the ability to protect interesting recordings from automatic deletion.

I'd eventually like to move everything onto a dedicated computer so my MacBook can go back to being a laptop rather than a marine life monitoring station.

## Where Things Stand

FishWatch is still collecting footage, and the original AI is still running. I'm keeping the experimental models separate until I can produce something that actually works reliably.

The goal is to develop an AI model specifically trained on marine life in Puget Sound, using footage collected from the environment it will actually be monitoring.

I'd also like to eventually expand FishWatch to other underwater cameras throughout the PNW, assuming I can get everything working the way I want at Redondo first.

I don't have a particular deadline for this project. It's something I'm enjoying experimenting with, and every time I get one thing working, I come up with three more things I want it to do.

The nice thing about this project is that even when the AI development isn't going well, FishWatch is still collecting more potential training data every day.

For now, more experimenting, more coding, and more fish.

You can check out FishWatch at [RunTime Dive Systems](https://runtimedivesystems.com/).

Josh
