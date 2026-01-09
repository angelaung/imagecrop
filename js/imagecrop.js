import '../bower_components/Jcrop/js/Jcrop.js';

var modalTemplate =
    '<div class="imagecrop modal" tabindex="-1" role="dialog" aria-labelledby="imagecrop-title" aria-hidden="true" data-backdrop="static">' +
    '<div class="modal-dialog modal-lg">' +
    '<div class="modal-content">' +
    '<div class="modal-header">' +
    '<h4 class="modal-title" id="imagecrop-title">Uploaded Image</h4>' +
    '<button type="button" class="close" data-dismiss="modal" aria-hidden="true">&times;</button>' +
    '</div>' +
    '<div class="modal-body row">' +
    '<div class="col-sm-6">' +
    '<h2>Click and Drag to Crop:</h2>' +
    '<div class="imagecrop-original">' +
    '<img class="imagecrop-image" hidden>' +
    '</div>' +
    '</div>' +
    '<div class="col-sm-6">' +
    '<h2>Preview:</h2>' +
    '<div class="imagecrop-preview">' +
    '<img alt="Crop Preview" class="imagecrop-preview-image" hidden>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div class="modal-footer">' +
    '<button type="button" class="imagecrop-cancel btn btn-default" data-dismiss="modal">Cancel</button>' +
    '<button type="button" class="imagecrop-crop btn btn-primary">Use Image</button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '</div>',
    modalLinkKredTemplate =
        '<div class="imagecrop modal" tabindex="-1" role="dialog" aria-labelledby="imagecrop-title" aria-hidden="true" data-backdrop="static">' +
        '<div class="modal-dialog modal-lg">' +
        '<div class="modal-content">' +
        '<div class="modal-header">' +
        '<h4 class="modal-title" id="imagecrop-title">Uploaded Image</h4>' +
        '<button type="button" class="close" data-dismiss="modal" aria-hidden="true">&times;</button>' +
        '</div>' +
        '<div class="modal-body row">' +
        '<div class="col-sm-6">' +
        '<h2>Click and Drag to Crop:</h2>' +
        '<div class="imagecrop-original">' +
        '<img class="imagecrop-image" hidden>' +
        '</div>' +
        '</div>' +
        '<div class="col-sm-6">' +
        '<h2>Preview:</h2>' +
        '<div class="imagecrop-preview">' +
        '<div class="imagecrop-linkkred-overlay">' +
        '<div class="steps-template">' +
        '<div class="steps-template-avatar"></div>' +
        '<div class="steps-template-links">' +
        '<div class="steps-template-link"></div>' +
        '<div class="steps-template-link"></div>' +
        '<div class="steps-template-link"></div>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<img alt="Crop Preview" class="imagecrop-preview-image" hidden>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
        '<button type="button" class="imagecrop-cancel btn btn-default" data-dismiss="modal">Cancel</button>' +
        '<button type="button" class="imagecrop-crop btn btn-primary">Crop</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</div>';

export default function ImageCrop(image, options) {
    options = options || {};

    var jcropInstance;
    var scaledWidth;
    var bounds = {
        x: 0,
        y: 0,
        w: image.width,
        h: image.height,
    };

    return new Promise(function (resolve, reject) {
        var $modal;

        if (options.name === 'background') {
            $modal = $(modalLinkKredTemplate).appendTo('body');
        } else {
            $modal = $(modalTemplate).appendTo('body');
        }

        if (options.className) {
            $modal.addClass(options.className);
        }

        var modal = $modal[0];
        $modal.on('shown.bs.modal', init);
        $modal.on('hide.bs.modal', handleCancel);
        $modal.modal();

        function init() {
            var sourceImage = modal.querySelector('.imagecrop-image');
            var previewImage = modal.querySelector('.imagecrop-preview-image');
            var cancelButton = modal.querySelector('.imagecrop-cancel')
            var cropButton = modal.querySelector('.imagecrop-crop')

            cancelButton.addEventListener('click', handleCancel);
            cropButton.addEventListener('click', handleCrop);

            previewImage.addEventListener('load', function () {
                // show the images once they load
                sourceImage.hidden = false;
                previewImage.hidden = false;

                scaledWidth = previewImage.clientWidth;

                // fix the dimensions of the image (iOS)
                sourceImage.width = scaledWidth;

                var onUpdate = getOnUpdate(),
                aspectRatio = options.aspectRatio || null,
                setSelect = options.setSelect || null,
                cropSize =
                  !!options.cropSize && !!options.cropSize.length
                    ? options.cropSize
                    : [],
                params = !!setSelect
                  ? {
                      keySupport: false,
                      minSize: [1, 1],
                      boxWidth: scaledWidth,
                      boxHeight: scaledWidth,
                      setSelect: [0, 0, cropSize[0], cropSize[1]],
                      /*canResize: false,
                      setResize: false,*/
                      onChange: onUpdate,
                      onSelect: onUpdate,
                    }
                  : {
                      keySupport: false,
                      minSize: [1, 1],
                      boxWidth: scaledWidth,
                      boxHeight: scaledWidth,
                      onChange: onUpdate,
                      onSelect: onUpdate,
                    };

                // only add aspectRatio if the it is set and read, otherwise
                // do not set and let aspectRatio be free.
                if (aspectRatio !== null) {
                    params.aspectRatio = aspectRatio;
                }

                $(sourceImage).Jcrop(params, function () {
                    jcropInstance = this;

                    // TODO: support other aspect ratios
                    if (aspectRatio === 1) {
                        var minSize = Math.max(image.width, image.height);

                        onUpdate({
                            w: minSize,
                            h: minSize,
                            x: (image.width - minSize) / 2,
                            y: (image.height - minSize) / 2
                        });
                    }
                });
            });

            sourceImage.src = image.src;
            previewImage.src = image.src;
        }

        function getOnUpdate() {
            var preview = modal.querySelector('.imagecrop-preview');
            var previewImage = modal.querySelector(
                '.imagecrop-preview-image'
            );
            var previewWidth = preview.clientWidth;
            var previewHeight = preview.clientHeight;
            var previewAspect = previewHeight / previewWidth;
            var previewScale = previewWidth / image.width;

            return function (cropBounds) {
                bounds = cropBounds;

                var cropAspect = bounds.h / bounds.w;
                var scaleX;
                var scaleY;

                if (cropAspect <= previewAspect) {
                    // if landscape, scale to exactly fit the previewWidth
                    preview.style.width = [previewWidth, 'px'].join('');
                    preview.style.height = [previewWidth * cropAspect, 'px'].join('');

                    scaleX = image.width / bounds.w;
                    scaleY = image.width * cropAspect / bounds.h;
                } else {
                    // if portrait, scale to exactly fit the previewHeight
                    preview.style.width = [previewHeight / cropAspect, 'px'].join('');
                    preview.style.height = [previewHeight, 'px'].join('');

                    scaleY = image.height / cropAspect / bounds.w;
                    scaleX = image.height / bounds.h;
                }

                var marginLeft = -scaleX * previewScale * bounds.x;
                var marginTop = -scaleY * previewScale * bounds.y;

                previewImage.style.width = [scaleX * previewWidth, 'px'].join('');
                previewImage.style.height = [scaleY * previewHeight, 'px'].join('');
                previewImage.style.marginLeft = [marginLeft, 'px'].join('');
                previewImage.style.marginTop = [marginTop, 'px'].join('');
            };
        }

        function handleCancel(event) {
            resolve({image: null});
        }

        function handleCrop(event) {
            $modal.find('.imagecrop-crop').html('Crop');
            resolve({
                width: bounds.w,
                height: bounds.h,
                left: bounds.x,
                top: bounds.y
            });

            destroy();
        }

        function destroy() {
            $modal.modal('hide');

            jcropInstance.destroy();

            // thanks to https://github.com/tapmodo/Jcrop/issues/265
            $.Jcrop.component.DragState.prototype.touch = null;

            $modal.remove();
        }
    });
}
